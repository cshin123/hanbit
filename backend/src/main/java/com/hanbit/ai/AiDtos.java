package com.hanbit.ai;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Request, response and model-output types for the AI endpoints, grouped in one file because each is a
 * one-line record.
 *
 * <p>There are two families:
 * <ul>
 *   <li><b>API types</b> ({@code ...Request}, {@code ...Reply}, {@link GeneratedStory}): what the React client
 *       sends and receives. Their JSON shape matches what the original app produced, so the client code that
 *       renders stories and chat bubbles did not change.</li>
 *   <li><b>Model output types</b> ({@code ...Output}): the shape Claude is asked to return. The SDK derives a JSON
 *       schema from each record and uses structured outputs, so the reply is guaranteed to parse. They avoid
 *       maps and nullable fields, which strict schemas don't allow; the service converts them to API types.</li>
 * </ul>
 * The {@code @JsonPropertyDescription} annotations become descriptions in that schema, which guides the model.
 */
public final class AiDtos {

	private AiDtos() {
	}

	// ───────────────────────── shared ─────────────────────────

	/** A Korean phrase with its English meaning. */
	public record Phrase(@JsonPropertyDescription("Korean text") String ko,
			@JsonPropertyDescription("English meaning") String en) {
	}

	/** One turn of a conversation. Assistant turns carry the model's earlier reply as JSON text. */
	public record ChatTurn(@NotBlank @Pattern(regexp = "user|assistant") String role,
			@NotBlank @Size(max = 4000) String content) {
	}

	// ───────────────────────── API: requests ─────────────────────────

	/**
	 * {@code POST /api/ai/chat}.
	 *
	 * @param scenario   the role-play setup, e.g. "You are a barista at a busy café in Seoul..."
	 * @param level      beginner, elementary or intermediate
	 * @param history    the conversation so far; empty to have the partner open the conversation
	 * @param knownWords words the learner has studied, so the partner can prefer them
	 */
	public record ChatRequest(@NotBlank @Size(max = 2000) String scenario, String level,
			@Valid @Size(max = 60) List<ChatTurn> history, @Size(max = 300) List<String> knownWords,
			@Size(max = 30) List<@Size(max = 200) String> weakWords, @Size(max = 60) List<@Size(max = 200) String> grammar) {
	}

	/** {@code POST /api/ai/story}. */
	public record StoryRequest(String level, @Size(max = 200) String topic, @Size(max = 300) List<String> knownWords) {
	}

	/** {@code POST /api/ai/explain}: break down a sentence, optionally focusing on one word in it. */
	public record ExplainRequest(@NotBlank @Size(max = 1000) String sentence, @Size(max = 100) String focus) {
	}

	/** {@code POST /api/ai/examples}: more example sentences for a grammar point. */
	public record ExamplesRequest(@NotBlank @Size(max = 200) String title, @NotBlank @Size(max = 300) String pattern) {
	}

	// ───────────────────────── API: responses ─────────────────────────

	/** {@code GET /api/ai/status}: whether AI features should be shown, and with which model. */
	public record AiStatus(boolean enabled, String model) {
	}

	/** A suggested fix for the learner's last message. */
	public record Correction(String corrected, String explanation) {
	}

	/**
	 * The partner's reply. Field names keep the original app's snake_case so the client renders them unchanged.
	 *
	 * @param correction null when the learner's last message was fine
	 */
	public record ChatReply(String reply, String reply_en, Correction correction, List<Phrase> suggestions,
			List<Phrase> new_words) {
	}

	/** A multiple-choice comprehension question; {@code a} is the index of the right option. */
	public record Question(String q, List<String> opts, int a) {
	}

	/**
	 * A generated story in exactly the format of the built-in ones, so the story reader treats both alike.
	 *
	 * @param sentences [Korean, English] pairs
	 * @param gloss     one {@code word=meaning} per line
	 */
	public record GeneratedStory(String id, String title, String titleEn, String emoji, int level, String unit,
			long generated, String topic, List<List<String>> sentences, String gloss, List<Question> questions) {
	}

	/** A plain-text answer, such as a sentence explanation. */
	public record TextReply(String text) {
	}

	/** Example sentences as [Korean, English] pairs. */
	public record ExamplesReply(List<List<String>> examples) {
	}

	// ───────────────────────── model output (structured outputs) ─────────────────────────

	public record CorrectionOutput(
			@JsonPropertyDescription("true only if the learner's last message had a mistake, sounded unnatural, or was in English") boolean needed,
			@JsonPropertyDescription("The corrected or natural Korean version; empty when not needed") String corrected,
			@JsonPropertyDescription("One sentence in English explaining the fix; empty when not needed") String explanation) {
	}

	public record ChatOutput(
			@JsonPropertyDescription("Your in-character reply in natural Korean, 1-3 short sentences") String reply,
			@JsonPropertyDescription("English translation of the reply") String replyEn,
			CorrectionOutput correction,
			@JsonPropertyDescription("Exactly 3 short replies the learner could say next, at their level") List<Phrase> suggestions,
			@JsonPropertyDescription("Up to 3 useful words from your reply the learner may not know, in dictionary form") List<Phrase> newWords) {
	}

	public record GlossEntry(
			@JsonPropertyDescription("A space-separated word exactly as it appears in the sentences, without punctuation") String word,
			@JsonPropertyDescription("Its meaning with a short breakdown of particles and endings") String meaning) {
	}

	public record QuestionOutput(@JsonPropertyDescription("Question in English") String q,
			@JsonPropertyDescription("Exactly 3 answer options in English") List<String> opts,
			@JsonPropertyDescription("Index (0-2) of the correct option") int answerIndex) {
	}

	public record StoryOutput(@JsonPropertyDescription("Korean title") String title,
			@JsonPropertyDescription("English title") String titleEn,
			@JsonPropertyDescription("One emoji for the story") String emoji,
			@JsonPropertyDescription("8-12 sentences, each with its English translation") List<Phrase> sentences,
			@JsonPropertyDescription("A gloss for EVERY space-separated word in the sentences") List<GlossEntry> gloss,
			@JsonPropertyDescription("3 multiple-choice comprehension questions") List<QuestionOutput> questions) {
	}

	public record ExamplesOutput(@JsonPropertyDescription("5 example sentences with translations") List<Phrase> examples) {
	}
}
