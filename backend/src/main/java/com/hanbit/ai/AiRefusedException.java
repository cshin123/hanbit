package com.hanbit.ai;

/**
 * Claude declined the request (stop reason {@code refusal}) even after the server-side fallback.
 * The API answers with HTTP 422 so the client can show "try rephrasing" instead of "try again later".
 */
public class AiRefusedException extends RuntimeException {

	public AiRefusedException(String message) {
		super(message);
	}
}
