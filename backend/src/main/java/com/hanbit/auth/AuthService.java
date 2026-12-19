package com.hanbit.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hanbit.progress.ProgressRepository;

/**
 * Accounts: creating them, looking them up for Spring Security, and limiting repeated failed sign-ins.
 *
 * <p>Before accounts existed, everyone's progress was saved under one profile called {@value #LEGACY_PROFILE}.
 * The first account created takes that progress over, so the person who has been using the app keeps it.
 */
@Service
public class AuthService implements UserDetailsService {

	private static final Logger log = LoggerFactory.getLogger(AuthService.class);

	/** The single profile id used before accounts. */
	public static final String LEGACY_PROFILE = "default";

	/** Failed sign-ins allowed per email within {@link #WINDOW} before further attempts are refused. */
	static final int MAX_FAILURES = 10;
	static final Duration WINDOW = Duration.ofMinutes(15);

	private final UserRepository users;
	private final ProgressRepository progress;
	private final PasswordEncoder encoder;
	private final Clock clock;
	private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

	public AuthService(UserRepository users, ProgressRepository progress, PasswordEncoder encoder, Clock clock) {
		this.users = users;
		this.progress = progress;
		this.encoder = encoder;
		this.clock = clock;
	}

	/** Emails are compared case-insensitively and without surrounding spaces. */
	public static String normalize(String email) {
		return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
	}

	/**
	 * Creates an account.
	 *
	 * @throws EmailTakenException if the email already has an account
	 */
	@Transactional
	public SignedInUser register(String email, String password) {
		String normalized = normalize(email);
		if (users.existsByEmail(normalized)) {
			throw new EmailTakenException();
		}
		boolean first = users.count() == 0;
		UserEntity user = users.save(new UserEntity(UUID.randomUUID().toString(), normalized, encoder.encode(password),
				clock.instant()));
		if (first && progress.reassign(LEGACY_PROFILE, user.getId()) > 0) {
			log.info("The first account ({}) took over the progress saved before accounts existed", normalized);
		}
		return new SignedInUser(user.getId(), user.getEmail());
	}

	/** The signed-in principal for an email that has just passed authentication. */
	@Transactional(readOnly = true)
	public SignedInUser signedIn(String email) {
		UserEntity u = users.findByEmail(normalize(email)).orElseThrow();
		return new SignedInUser(u.getId(), u.getEmail());
	}

	/** For Spring Security's password check. The username is the email. */
	@Override
	@Transactional(readOnly = true)
	public UserDetails loadUserByUsername(String email) {
		UserEntity u = users.findByEmail(normalize(email))
				.orElseThrow(() -> new UsernameNotFoundException("No account for that email"));
		return User.withUsername(u.getEmail()).password(u.getPasswordHash()).authorities(List.of()).build();
	}

	/** @throws TooManyAttemptsException if this email has failed too often recently */
	public void checkNotLockedOut(String email) {
		Deque<Instant> recent = failures.get(normalize(email));
		if (recent == null) return;
		synchronized (recent) {
			prune(recent);
			if (recent.size() >= MAX_FAILURES) throw new TooManyAttemptsException();
		}
	}

	public void recordFailure(String email) {
		Deque<Instant> recent = failures.computeIfAbsent(normalize(email), k -> new ArrayDeque<>());
		synchronized (recent) {
			prune(recent);
			recent.addLast(clock.instant());
		}
	}

	public void clearFailures(String email) {
		failures.remove(normalize(email));
	}

	private void prune(Deque<Instant> recent) {
		Instant cutoff = clock.instant().minus(WINDOW);
		while (!recent.isEmpty() && recent.peekFirst().isBefore(cutoff)) recent.removeFirst();
	}

	/** 409: an account with that email exists. */
	public static class EmailTakenException extends RuntimeException {
		public EmailTakenException() {
			super("An account with that email already exists. Sign in instead.");
		}
	}

	/** 429: too many failed sign-ins for one email. */
	public static class TooManyAttemptsException extends RuntimeException {
		public TooManyAttemptsException() {
			super("Too many failed sign-ins. Wait 15 minutes and try again.");
		}
	}
}
