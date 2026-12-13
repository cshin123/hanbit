package com.hanbit.ai;

import java.util.List;

import com.hanbit.ai.AiDtos.ChatTurn;

/**
 * The one place the server talks to Claude.
 *
 * <p>{@link AiService} builds prompts and post-processes replies; this interface only sends a request and
 * returns the result. Keeping it this narrow means service tests replace it with a mock and never call
 * the real API, and a different provider or a recorded-response fake could be swapped in later.
 */
public interface ClaudeGateway {

	/** How hard the model should think: lower is faster and cheaper. */
	enum Effort { LOW, MEDIUM, HIGH }

	/**
	 * Sends a conversation and returns the reply parsed into {@code type} (structured outputs).
	 *
	 * @param system    the system prompt
	 * @param messages  alternating user/assistant turns, ending with a user turn
	 * @param type      a record whose fields define the JSON schema of the reply
	 * @param effort    thinking effort
	 * @param maxTokens upper bound on the reply, thinking included
	 * @throws AiUnavailableException if there are no credentials or the API call fails
	 * @throws AiRefusedException     if the model declines the request
	 */
	<T> T structured(String system, List<ChatTurn> messages, Class<T> type, Effort effort, long maxTokens);

	/** Like {@link #structured} but returns the reply as plain text. */
	String text(String system, List<ChatTurn> messages, Effort effort, long maxTokens);
}
