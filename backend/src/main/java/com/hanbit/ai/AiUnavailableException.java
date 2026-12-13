package com.hanbit.ai;

/**
 * The AI feature could not run: AI is switched off, there are no credentials, or the Claude API failed
 * (rate limit, outage, network). The API answers with HTTP 503 and this message, which is written for the learner.
 */
public class AiUnavailableException extends RuntimeException {

	public AiUnavailableException(String message) {
		super(message);
	}

	public AiUnavailableException(String message, Throwable cause) {
		super(message, cause);
	}
}
