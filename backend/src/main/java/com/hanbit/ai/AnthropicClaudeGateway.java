package com.hanbit.ai;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.errors.AnthropicIoException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.errors.NoCredentialsException;
import com.anthropic.errors.OverloadedException;
import com.anthropic.errors.PermissionDeniedException;
import com.anthropic.errors.RateLimitException;
import com.anthropic.errors.UnauthorizedException;
import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.BetaMessage;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaRefusalStopDetails;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.anthropic.models.beta.messages.StructuredMessage;
import com.anthropic.models.beta.messages.StructuredMessageCreateParams;
import com.hanbit.ai.AiDtos.ChatTurn;

/**
 * {@link ClaudeGateway} backed by the official Anthropic Java SDK.
 *
 * <p>Request settings used for every call:
 * <ul>
 *   <li><b>Model</b> from {@code hanbit.ai.model}.</li>
 *   <li><b>Effort</b> per feature: low for chat and explanations (fast replies), medium for stories.</li>
 *   <li><b>Structured outputs</b>: the reply is constrained to the JSON schema of a record, so parsing cannot fail.</li>
 *   <li><b>Refusal fallback</b>: the {@code server-side-fallback-2026-07-01} beta with {@code fallbacks: "default"}.
 *       If the model's safety classifier declines a request (rare for language practice, but possible with
 *       free-text scenarios), the API retries it on a fallback model instead of failing.</li>
 * </ul>
 *
 * <p>Credentials: {@link AnthropicOkHttpClient#fromEnv()} reads {@code ANTHROPIC_API_KEY}, or the profile that
 * {@code ant auth login} stores. The client is built on first use, so the server starts even without credentials
 * and the AI endpoints return a clear 503 instead.
 */
@Component
public class AnthropicClaudeGateway implements ClaudeGateway {

	private static final Logger log = LoggerFactory.getLogger(AnthropicClaudeGateway.class);

	private final AiProperties properties;
	private volatile AnthropicClient client;

	public AnthropicClaudeGateway(AiProperties properties) {
		this.properties = properties;
	}

	@Override
	public <T> T structured(String system, List<ChatTurn> messages, Class<T> type, Effort effort, long maxTokens) {
		StructuredMessageCreateParams.Builder<T> params = MessageCreateParams.builder()
				.model(properties.model())
				.maxTokens(maxTokens)
				.system(system)
				.addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
				.fallbacksDefault()
				.outputConfig(type, toEffort(effort));
		for (ChatTurn turn : messages) {
			if ("assistant".equals(turn.role())) {
				params.addAssistantMessage(turn.content());
			} else {
				params.addUserMessage(turn.content());
			}
		}

		StructuredMessage<T> response = call(() -> client().beta().messages().create(params.build()));
		checkStop(response.stopReason().orElse(null), response.stopDetails().orElse(null));
		return response.content().stream()
				.flatMap(block -> block.text().stream())
				.map(textBlock -> textBlock.text())
				.filter(Objects::nonNull)
				.findFirst()
				.orElseThrow(() -> new AiUnavailableException("The AI reply was empty. Please try again."));
	}

	@Override
	public String text(String system, List<ChatTurn> messages, Effort effort, long maxTokens) {
		MessageCreateParams.Builder params = MessageCreateParams.builder()
				.model(properties.model())
				.maxTokens(maxTokens)
				.system(system)
				.addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
				.fallbacksDefault()
				.outputConfig(BetaOutputConfig.builder().effort(toEffort(effort)).build());
		for (ChatTurn turn : messages) {
			if ("assistant".equals(turn.role())) {
				params.addAssistantMessage(turn.content());
			} else {
				params.addUserMessage(turn.content());
			}
		}

		BetaMessage response = call(() -> client().beta().messages().create(params.build()));
		checkStop(response.stopReason().orElse(null), response.stopDetails().orElse(null));
		return response.content().stream()
				.flatMap(block -> block.text().stream())
				.map(textBlock -> textBlock.text())
				.collect(Collectors.joining())
				.trim();
	}

	/** Builds the SDK client on first use (double-checked locking, since requests run on many threads). */
	private AnthropicClient client() {
		AnthropicClient c = client;
		if (c == null) {
			synchronized (this) {
				c = client;
				if (c == null) {
					client = c = AnthropicOkHttpClient.fromEnv();
				}
			}
		}
		return c;
	}

	private static BetaOutputConfig.Effort toEffort(Effort effort) {
		return switch (effort) {
			case LOW -> BetaOutputConfig.Effort.LOW;
			case MEDIUM -> BetaOutputConfig.Effort.MEDIUM;
			case HIGH -> BetaOutputConfig.Effort.HIGH;
		};
	}

	/**
	 * Refusals and truncation arrive as a normal 200 response, so check the stop reason before reading content.
	 */
	private static void checkStop(BetaStopReason reason, BetaRefusalStopDetails details) {
		if (BetaStopReason.REFUSAL.equals(reason)) {
			String why = details == null ? "" : details.explanation().orElse("");
			log.info("Claude declined a request: {}", why);
			throw new AiRefusedException("The AI declined this request. Try rephrasing it.");
		}
		if (BetaStopReason.MAX_TOKENS.equals(reason)) {
			throw new AiUnavailableException("The AI reply was cut off. Please try again.");
		}
	}

	/**
	 * Runs an SDK call and turns its exceptions into messages a learner can act on. Most specific first:
	 * the SDK already retries rate limits and overloads twice before throwing.
	 */
	private static <R> R call(java.util.function.Supplier<R> request) {
		try {
			return request.get();
		} catch (NoCredentialsException e) {
			throw new AiUnavailableException(
					"No Anthropic credentials on the server. Run `ant auth login` or set ANTHROPIC_API_KEY, then restart it.", e);
		} catch (UnauthorizedException | PermissionDeniedException e) {
			throw new AiUnavailableException("The server's Anthropic credentials were rejected. Check the API key.", e);
		} catch (RateLimitException e) {
			throw new AiUnavailableException("The AI is rate-limited right now. Wait a minute and try again.", e);
		} catch (OverloadedException e) {
			throw new AiUnavailableException("The AI is busy right now. Please try again shortly.", e);
		} catch (AnthropicServiceException e) {
			log.warn("Claude API error {}", e.statusCode(), e);
			throw new AiUnavailableException("The AI service returned an error (" + e.statusCode() + "). Please try again.", e);
		} catch (AnthropicIoException e) {
			throw new AiUnavailableException("Could not reach the AI service. Check the server's internet connection.", e);
		}
	}
}
