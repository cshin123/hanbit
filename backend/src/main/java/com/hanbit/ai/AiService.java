package com.hanbit.ai;

import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.hanbit.ai.AiDtos.AiStatus;
import com.hanbit.ai.AiDtos.ChatOutput;
import com.hanbit.ai.AiDtos.ChatReply;
import com.hanbit.ai.AiDtos.ChatRequest;
import com.hanbit.ai.AiDtos.ChatTurn;
import com.hanbit.ai.AiDtos.Correction;
import com.hanbit.ai.AiDtos.ExamplesOutput;
import com.hanbit.ai.AiDtos.ExamplesReply;
import com.hanbit.ai.AiDtos.ExamplesRequest;
import com.hanbit.ai.AiDtos.ExplainRequest;
import com.hanbit.ai.AiDtos.GeneratedStory;
import com.hanbit.ai.AiDtos.Phrase;
import com.hanbit.ai.AiDtos.Question;
import com.hanbit.ai.AiDtos.StoryOutput;
import com.hanbit.ai.AiDtos.StoryRequest;
import com.hanbit.ai.AiDtos.TextReply;
import com.hanbit.ai.ClaudeGateway.Effort;

/**
 * The AI features: conversation partner, story generator, sentence explanations and extra grammar examples.
 *
 * <p>Each method follows the same three steps: build the prompt ({@link Prompts}), ask the {@link ClaudeGateway}
 * for a typed reply, then reshape that reply into what the client expects. The reshaping is where the
 * interesting rules live, for example clamping a question's answer index or turning the gloss list into the
 * {@code word=meaning} lines the story reader understands. Those rules are what the unit tests cover.
 */
@Service
public class AiService {

	private final ClaudeGateway gateway;
	private final AiProperties properties;
	private final CredentialProbe credentials;
	private final Clock clock;

	public AiService(ClaudeGateway gateway, AiProperties properties, CredentialProbe credentials, Clock clock) {
		this.gateway = gateway;
		this.properties = properties;
		this.credentials = credentials;
		this.clock = clock;
	}

	/** Whether the client should show AI features. */
	public AiStatus status() {
		return new AiStatus(properties.enabled() && credentials.available(), properties.model());
	}

	/**
	 * One turn of the conversation partner.
	 *
	 * @throws IllegalArgumentException if the history does not end with the learner's message
	 */
	public ChatReply chat(ChatRequest request) {
		requireEnabled();
		List<ChatTurn> history = request.history() == null ? List.of() : request.history();
		if (!history.isEmpty() && !"user".equals(history.getLast().role())) {
			throw new IllegalArgumentException("The conversation must end with the learner's message");
		}
		// With no history the partner opens the conversation; the API needs a user turn to answer.
		List<ChatTurn> messages = history.isEmpty() ? List.of(new ChatTurn("user", Prompts.OPENING)) : history;

		ChatOutput out = gateway.structured(Prompts.chat(request.scenario(), request.level(), request.knownWords(),
				request.weakWords(), request.grammar()),
				messages, ChatOutput.class, Effort.LOW, 8000);

		Correction correction = out.correction() != null && out.correction().needed()
				&& out.correction().corrected() != null && !out.correction().corrected().isBlank()
						? new Correction(out.correction().corrected(), out.correction().explanation())
						: null;
		return new ChatReply(out.reply(), out.replyEn(), correction, limit(out.suggestions(), 3),
				limit(out.newWords(), 3));
	}

	/** Writes a graded story in the same format as the built-in ones. */
	public GeneratedStory story(StoryRequest request) {
		requireEnabled();
		StoryOutput out = gateway.structured(Prompts.STORY_SYSTEM,
				List.of(new ChatTurn("user", Prompts.story(request.level(), request.topic(), request.knownWords()))),
				StoryOutput.class, Effort.MEDIUM, 16000);
		if (out.sentences() == null || out.sentences().isEmpty()) {
			throw new AiUnavailableException("The AI returned an empty story. Please try again.");
		}

		List<List<String>> sentences = out.sentences().stream().map(p -> List.of(p.ko(), p.en())).toList();
		// The reader parses gloss as one "word=meaning" per line; '=' or a newline inside a field would break that.
		StringBuilder gloss = new StringBuilder();
		for (var g : nullToEmpty(out.gloss())) {
			if (g.word() == null || g.word().isBlank()) continue;
			gloss.append(clean(g.word())).append('=').append(clean(g.meaning())).append('\n');
		}
		List<Question> questions = new ArrayList<>();
		for (var q : nullToEmpty(out.questions())) {
			if (q.opts() == null || q.opts().isEmpty()) continue;
			int answer = Math.clamp(q.answerIndex(), 0, q.opts().size() - 1);
			questions.add(new Question(q.q(), q.opts(), answer));
		}

		return new GeneratedStory("ai-" + UUID.randomUUID().toString().substring(0, 8), out.title(), out.titleEn(),
				out.emoji(), levelNumber(request.level()), "ai", clock.millis(), request.topic(), sentences,
				gloss.toString().trim(), questions);
	}

	/** A short plain-text breakdown of a sentence, optionally focused on one word. */
	public TextReply explain(ExplainRequest request) {
		requireEnabled();
		String text = gateway.text(Prompts.EXPLAIN_SYSTEM,
				List.of(new ChatTurn("user", Prompts.explain(request.sentence(), request.focus()))), Effort.LOW, 4000);
		return new TextReply(text);
	}

	/** Five new example sentences for a grammar point. */
	public ExamplesReply examples(ExamplesRequest request) {
		requireEnabled();
		ExamplesOutput out = gateway.structured(Prompts.EXAMPLES_SYSTEM,
				List.of(new ChatTurn("user", Prompts.examples(request.title(), request.pattern()))),
				ExamplesOutput.class, Effort.LOW, 4000);
		return new ExamplesReply(nullToEmpty(out.examples()).stream().map(p -> List.of(p.ko(), p.en())).toList());
	}

	private void requireEnabled() {
		if (!properties.enabled()) {
			throw new AiUnavailableException("AI features are switched off on this server.");
		}
	}

	/** Maps the level name to the story level number used by the reader: 1, 2 or 3. */
	static int levelNumber(String level) {
		if ("intermediate".equals(level)) return 3;
		if ("elementary".equals(level)) return 2;
		return 1;
	}

	private static String clean(String s) {
		return s == null ? "" : s.replace('\n', ' ').replace('=', ':').trim();
	}

	private static <T> List<T> nullToEmpty(List<T> list) {
		return list == null ? List.of() : list;
	}

	private static List<Phrase> limit(List<Phrase> list, int max) {
		return nullToEmpty(list).stream().limit(max).toList();
	}
}
