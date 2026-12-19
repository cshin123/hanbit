package com.hanbit.ai;

import java.util.List;
import java.util.Map;

/**
 * The prompt text for every AI feature, kept apart from the request plumbing so it can be read and tuned on
 * its own. The wording follows the original app's prompts; the JSON format instructions are gone because the
 * reply shape is now enforced by structured outputs (see {@link AiDtos}).
 */
final class Prompts {

	private Prompts() {
	}

	/** What each level means to the model, in concrete terms (speech level, sentence length, grammar). */
	static final Map<String, String> LEVELS = Map.of(
			"beginner", "absolute beginner (knows Hangul and ~100 basic words; use very short sentences, 해요체, present tense mostly)",
			"elementary", "elementary (TOPIK 1-2; short sentences, 해요체, common grammar like -고 싶어요, -았/었어요, -(으)ㄹ 거예요, -아서/어서)",
			"intermediate", "intermediate (TOPIK 3-4; natural 해요체 with connective endings, some idioms)");

	/** The first user turn when the learner has not said anything yet. */
	static final String OPENING = "(The learner has just joined. Open the conversation for this scenario.)";

	static String level(String level) {
		return LEVELS.getOrDefault(level == null ? "" : level, LEVELS.get("beginner"));
	}

	private static String words(List<String> known, String whenEmpty) {
		return known == null || known.isEmpty() ? whenEmpty : String.join(", ", known);
	}

	static String chat(String scenario, String level, List<String> known, List<String> weak, List<String> grammar) {
		return """
				You are a warm, encouraging Korean conversation partner for an English-speaking learner.
				Learner level: %s.
				Scenario: %s
				Words the learner has studied (prefer these): %s.
				Words the learner keeps forgetting: %s.
				Grammar the learner has studied: %s.

				Rules:
				- When it fits the scenario, work one of the words the learner keeps forgetting into your reply so they \
				meet it again. Do it naturally, at most one per turn, and do not point out that you are doing it.
				- Prefer the grammar the learner has studied; avoid patterns well beyond it.
				- Stay in character for the scenario and keep the conversation moving with a question or prompt.
				- Reply in natural Korean suited to the level: 1-3 short sentences. Use 해요체 unless the scenario demands otherwise.
				- Check the learner's LAST message. If it has a mistake or sounds unnatural, give a corrected version and a \
				one-sentence explanation in English. If it was in English, show how to say it in Korean. If it is fine, \
				set correction.needed to false.
				- Offer 3 short replies the learner could say next, at their level.
				- List up to 3 useful words from YOUR reply that a learner at this level may not know.
				- Earlier assistant turns are shown as JSON; they are your own previous replies.
				""".formatted(level(level), scenario, words(known, "(very few yet)"), words(weak, "(none yet)"),
				words(grammar, "(none yet)"));
	}

	static final String STORY_SYSTEM =
			"You write short graded reading stories in Korean for English-speaking learners. "
					+ "Accuracy of the Korean and of the glosses is essential.";

	static String story(String level, String topic, List<String> known) {
		return """
				Write an original short story in Korean.
				Level: %s
				Topic: %s
				Length: 8-12 sentences. Reuse these known words where natural: %s.
				Gloss EVERY space-separated word exactly as it appears in the sentences (without punctuation), with its \
				meaning and a short breakdown of particles/endings.
				Write 3 multiple-choice comprehension questions in English, each with 3 options.
				""".formatted(level(level), topic == null || topic.isBlank() ? "everyday life in Korea" : topic,
				words(known, "(beginner basics)"));
	}

	static final String EXPLAIN_SYSTEM =
			"You are a concise, accurate Korean teacher. Explain for an English-speaking learner. "
					+ "Use short markdown-free plain text with line breaks. No more than 140 words.";

	static String explain(String sentence, String focus) {
		String base = "Break down this Korean sentence word by word (meaning, particles, verb endings), "
				+ "then note any grammar pattern worth remembering:\n\n" + sentence;
		return focus == null || focus.isBlank() ? base : base + "\n\nFocus on the word: " + focus;
	}

	static final String EXAMPLES_SYSTEM = "You are an accurate Korean teacher.";

	static String examples(String title, String pattern) {
		return "Give 5 new, natural example sentences for the Korean grammar point \"" + title + "\" (" + pattern
				+ ") at beginner-to-elementary level, each with an English translation.";
	}
}
