package com.hanbit.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Request and response bodies of {@code /api/auth}. */
public final class AuthDtos {

	private AuthDtos() {
	}

	/** Shortest password accepted. */
	public static final int MIN_PASSWORD = 8;

	/** {@code POST /api/auth/register}. */
	public record RegisterRequest(
			@NotBlank(message = "Enter your email.") @Email(message = "That doesn't look like an email address.") @Size(max = 254) String email,
			@NotBlank(message = "Choose a password.") @Size(min = MIN_PASSWORD, max = 128, message = "Use a password of 8 to 128 characters.") String password) {
	}

	/** {@code POST /api/auth/login}. */
	public record LoginRequest(@NotBlank(message = "Enter your email.") @Size(max = 254) String email,
			@NotBlank(message = "Enter your password.") @Size(max = 128) String password) {
	}

	/** The signed-in account, as {@code GET /api/auth/me} and sign-in return it. */
	public record Me(String id, String email) {

		static Me of(SignedInUser u) {
			return new Me(u.id(), u.email());
		}
	}
}
