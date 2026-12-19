package com.hanbit.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;

import com.hanbit.progress.ProgressRepository;

class AuthServiceTest {

	UserRepository users = mock(UserRepository.class);
	ProgressRepository progress = mock(ProgressRepository.class);
	MutableClock clock = new MutableClock(Instant.parse("2026-12-19T10:00:00Z"));
	AuthService auth = new AuthService(users, progress, PasswordEncoderFactories.createDelegatingPasswordEncoder(), clock);

	@BeforeEach
	void saveReturnsItsArgument() {
		when(users.save(any())).thenAnswer(i -> i.getArgument(0));
	}

	@Test
	void theFirstAccountTakesOverTheProgressSavedBeforeAccounts() {
		when(users.count()).thenReturn(0L);
		SignedInUser u = auth.register(" Me@Example.com ", "correct horse");
		assertThat(u.email()).isEqualTo("me@example.com");
		verify(progress).reassign(AuthService.LEGACY_PROFILE, u.id());
	}

	@Test
	void laterAccountsStartFresh() {
		when(users.count()).thenReturn(1L);
		auth.register("you@example.com", "correct horse");
		verify(progress, never()).reassign(anyString(), anyString());
	}

	@Test
	void aTakenEmailIsRefused() {
		when(users.existsByEmail(eq("me@example.com"))).thenReturn(true);
		assertThatThrownBy(() -> auth.register("ME@example.com", "correct horse"))
				.isInstanceOf(AuthService.EmailTakenException.class);
	}

	@Test
	void lockoutLiftsAfterTheWindow() {
		for (int i = 0; i < AuthService.MAX_FAILURES; i++) auth.recordFailure("me@example.com");
		assertThatThrownBy(() -> auth.checkNotLockedOut("ME@example.com"))
				.isInstanceOf(AuthService.TooManyAttemptsException.class);
		clock.now = clock.now.plus(AuthService.WINDOW).plusSeconds(1);
		auth.checkNotLockedOut("me@example.com");
	}

	@Test
	void clearingFailuresLiftsTheLockout() {
		for (int i = 0; i < AuthService.MAX_FAILURES; i++) auth.recordFailure("me@example.com");
		auth.clearFailures("me@example.com");
		auth.checkNotLockedOut("me@example.com");
	}

	/** A clock the test can move forward. */
	static final class MutableClock extends Clock {
		Instant now;

		MutableClock(Instant now) {
			this.now = now;
		}

		@Override
		public Instant instant() {
			return now;
		}

		@Override
		public java.time.ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		@Override
		public Clock withZone(java.time.ZoneId zone) {
			return this;
		}
	}
}
