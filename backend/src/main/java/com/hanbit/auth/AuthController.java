package com.hanbit.auth;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hanbit.auth.AuthDtos.LoginRequest;
import com.hanbit.auth.AuthDtos.Me;
import com.hanbit.auth.AuthDtos.RegisterRequest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

/**
 * Accounts.
 *
 * <ul>
 *   <li>{@code GET /api/auth/me}: the signed-in account, or 401</li>
 *   <li>{@code POST /api/auth/register}: create an account and sign in; 409 if the email is taken</li>
 *   <li>{@code POST /api/auth/login}: sign in; 401 for a wrong email or password, 429 after repeated failures</li>
 *   <li>{@code POST /api/auth/logout}: sign out (handled by Spring Security, see {@link SecurityConfig})</li>
 * </ul>
 * Signing in stores the account in the server session (cookie {@code JSESSIONID}). The old session is
 * discarded first so a session id seen before sign-in can't be reused afterwards.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService auth;
	private final AuthenticationManager authenticationManager;
	private final SecurityContextRepository contextRepository;

	public AuthController(AuthService auth, AuthenticationManager authenticationManager,
			SecurityContextRepository contextRepository) {
		this.auth = auth;
		this.authenticationManager = authenticationManager;
		this.contextRepository = contextRepository;
	}

	@GetMapping("/me")
	public ResponseEntity<Me> me(@AuthenticationPrincipal SignedInUser user) {
		return user == null ? ResponseEntity.status(HttpStatus.UNAUTHORIZED).build() : ResponseEntity.ok(Me.of(user));
	}

	@PostMapping("/register")
	public ResponseEntity<Me> register(@Valid @RequestBody RegisterRequest body, HttpServletRequest request,
			HttpServletResponse response) {
		SignedInUser user = auth.register(body.email(), body.password());
		signIn(user, request, response);
		return ResponseEntity.status(HttpStatus.CREATED).body(Me.of(user));
	}

	@PostMapping("/login")
	public Me login(@Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
		String email = AuthService.normalize(body.email());
		auth.checkNotLockedOut(email);
		try {
			authenticationManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(email, body.password()));
		} catch (AuthenticationException e) {
			auth.recordFailure(email);
			throw e;
		}
		auth.clearFailures(email);
		SignedInUser user = auth.signedIn(email);
		signIn(user, request, response);
		return Me.of(user);
	}

	private void signIn(SignedInUser user, HttpServletRequest request, HttpServletResponse response) {
		HttpSession old = request.getSession(false);
		if (old != null) old.invalidate();
		SecurityContext context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user, null, List.of()));
		SecurityContextHolder.setContext(context);
		contextRepository.saveContext(context, request, response);
	}
}
