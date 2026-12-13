package com.hanbit.ai;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hanbit.ai.AiDtos.AiStatus;
import com.hanbit.ai.AiDtos.ChatReply;
import com.hanbit.ai.AiDtos.ChatRequest;
import com.hanbit.ai.AiDtos.ExamplesReply;
import com.hanbit.ai.AiDtos.ExamplesRequest;
import com.hanbit.ai.AiDtos.ExplainRequest;
import com.hanbit.ai.AiDtos.GeneratedStory;
import com.hanbit.ai.AiDtos.StoryRequest;
import com.hanbit.ai.AiDtos.TextReply;

import jakarta.validation.Valid;

/**
 * Optional AI features. The browser never sees an API key: it calls these endpoints and the server calls Claude.
 *
 * <ul>
 *   <li>{@code GET  /api/ai/status}: {@code {enabled, model}}</li>
 *   <li>{@code POST /api/ai/chat}: conversation partner turn</li>
 *   <li>{@code POST /api/ai/story}: graded story</li>
 *   <li>{@code POST /api/ai/explain}: sentence breakdown</li>
 *   <li>{@code POST /api/ai/examples}: extra grammar examples</li>
 * </ul>
 * Errors: 400 invalid request, 422 the model declined, 503 AI unavailable (see {@code ApiExceptionHandler}).
 */
@RestController
@RequestMapping("/api/ai")
public class AiController {

	private final AiService ai;

	public AiController(AiService ai) {
		this.ai = ai;
	}

	@GetMapping("/status")
	public AiStatus status() {
		return ai.status();
	}

	@PostMapping("/chat")
	public ChatReply chat(@Valid @RequestBody ChatRequest request) {
		return ai.chat(request);
	}

	@PostMapping("/story")
	public GeneratedStory story(@Valid @RequestBody StoryRequest request) {
		return ai.story(request);
	}

	@PostMapping("/explain")
	public TextReply explain(@Valid @RequestBody ExplainRequest request) {
		return ai.explain(request);
	}

	@PostMapping("/examples")
	public ExamplesReply examples(@Valid @RequestBody ExamplesRequest request) {
		return ai.examples(request);
	}
}
