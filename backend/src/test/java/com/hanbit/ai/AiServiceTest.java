package com.hanbit.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.hanbit.ai.AiDtos.ChatOutput;
import com.hanbit.ai.AiDtos.ChatReply;
import com.hanbit.ai.AiDtos.ChatRequest;
import com.hanbit.ai.AiDtos.ChatTurn;
import com.hanbit.ai.AiDtos.CorrectionOutput;
import com.hanbit.ai.AiDtos.ExamplesOutput;
import com.hanbit.ai.AiDtos.ExamplesRequest;
import com.hanbit.ai.AiDtos.ExplainRequest;
import com.hanbit.ai.AiDtos.GeneratedStory;
import com.hanbit.ai.AiDtos.GlossEntry;
import com.hanbit.ai.AiDtos.Phrase;
import com.hanbit.ai.AiDtos.QuestionOutput;
import com.hanbit.ai.AiDtos.StoryOutput;
import com.hanbit.ai.AiDtos.StoryRequest;
import com.hanbit.ai.ClaudeGateway.Effort;

/**
 * Unit tests for {@link AiService}. The {@link ClaudeGateway} is a Mockito mock, so no request leaves the
 * machine; the tests check what the service sends (prompts, effort, message order) and how it reshapes
 * the model's reply for the client.
 */
class AiServiceTest {

	ClaudeGateway gateway = mock(ClaudeGateway.class);
	CredentialProbe credentials = mock(CredentialProbe.class);
	Clock clock = Clock.fixed(Instant.parse("2026-12-12T10:00:00Z"), ZoneOffset.UTC);
	AiService service;

	@BeforeEach
	void setUp() {
		when(credentials.available()).thenReturn(true);
		service = new AiService(gateway, new AiProperties("claude-test", true), credentials, clock);
	}

	private static ChatOutput chatOutput(CorrectionOutput correction) {
		return new ChatOutput("안녕하세요!", "Hello!", correction,
				List.of(new Phrase("a", "1"), new Phrase("b", "2"), new Phrase("c", "3"), new Phrase("d", "4")),
				List.of(new Phrase("주문하다", "to order")));
	}

	// ───────── status ─────────

	@Test
	void statusNeedsBothTheSwitchAndCredentials() {
		assertThat(service.status().enabled()).isTrue();
		assertThat(service.status().model()).isEqualTo("claude-test");

		when(credentials.available()).thenReturn(false);
		assertThat(service.status().enabled()).isFalse();

		AiService off = new AiService(gateway, new AiProperties("m", false), credentials, clock);
		when(credentials.available()).thenReturn(true);
		assertThat(off.status().enabled()).isFalse();
	}

	@Test
	void everyFeatureFailsFastWhenSwitchedOff() {
		AiService off = new AiService(gateway, new AiProperties("m", false), credentials, clock);

		assertThatThrownBy(() -> off.chat(new ChatRequest("cafe", "beginner", List.of(), List.of(), null, null)))
				.isInstanceOf(AiUnavailableException.class);
		assertThatThrownBy(() -> off.story(new StoryRequest("beginner", null, List.of())))
				.isInstanceOf(AiUnavailableException.class);
		verifyNoInteractions(gateway);
	}

	// ───────── chat ─────────

	@Test
	@SuppressWarnings("unchecked")
	void emptyHistoryAsksThePartnerToOpenTheConversation() {
		when(gateway.structured(anyString(), any(), eq(ChatOutput.class), any(), anyLong()))
				.thenReturn(chatOutput(new CorrectionOutput(false, "", "")));

		service.chat(new ChatRequest("You are a barista.", "beginner", List.of(), List.of("커피"), null, null));

		ArgumentCaptor<List<ChatTurn>> messages = ArgumentCaptor.forClass(List.class);
		ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
		verify(gateway).structured(system.capture(), messages.capture(), eq(ChatOutput.class), eq(Effort.LOW), anyLong());
		assertThat(messages.getValue()).containsExactly(new ChatTurn("user", Prompts.OPENING));
		assertThat(system.getValue()).contains("You are a barista.").contains("커피").contains("absolute beginner");
	}

	@Test
	void promptIncludesWeakWordsAndStudiedGrammar() {
		when(gateway.structured(anyString(), any(), eq(ChatOutput.class), any(), anyLong()))
				.thenReturn(chatOutput(new CorrectionOutput(false, "", "")));

		service.chat(new ChatRequest("s", "beginner", List.of(), List.of(), List.of("우유 (milk)"),
				List.of("-고 싶어요 (want to)")));

		ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
		verify(gateway).structured(system.capture(), any(), eq(ChatOutput.class), any(), anyLong());
		assertThat(system.getValue()).contains("keeps forgetting: 우유 (milk).")
				.contains("Grammar the learner has studied: -고 싶어요 (want to).");
	}

	@Test
	void missingLearnerContextIsSaidPlainly() {
		when(gateway.structured(anyString(), any(), eq(ChatOutput.class), any(), anyLong()))
				.thenReturn(chatOutput(new CorrectionOutput(false, "", "")));

		service.chat(new ChatRequest("s", "beginner", List.of(), null, null, null));

		ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
		verify(gateway).structured(system.capture(), any(), eq(ChatOutput.class), any(), anyLong());
		assertThat(system.getValue()).contains("keeps forgetting: (none yet).");
	}

	@Test
	void correctionIsNullWhenNotNeededAndListsAreCapped() {
		when(gateway.structured(anyString(), any(), eq(ChatOutput.class), any(), anyLong()))
				.thenReturn(chatOutput(new CorrectionOutput(false, "", "")));

		ChatReply reply = service.chat(new ChatRequest("s", "beginner", List.of(new ChatTurn("user", "안녕")), null, null, null));

		assertThat(reply.reply()).isEqualTo("안녕하세요!");
		assertThat(reply.reply_en()).isEqualTo("Hello!");
		assertThat(reply.correction()).isNull();
		assertThat(reply.suggestions()).hasSize(3);
		assertThat(reply.new_words()).extracting(Phrase::ko).containsExactly("주문하다");
	}

	@Test
	void correctionIsPassedOnWhenNeeded() {
		when(gateway.structured(anyString(), any(), eq(ChatOutput.class), any(), anyLong()))
				.thenReturn(chatOutput(new CorrectionOutput(true, "커피 한 잔 주세요.", "Drinks are counted with 잔.")));

		ChatReply reply = service.chat(new ChatRequest("s", "beginner", List.of(new ChatTurn("user", "커피 한 개 주세요")), null, null, null));

		assertThat(reply.correction()).isNotNull();
		assertThat(reply.correction().corrected()).isEqualTo("커피 한 잔 주세요.");
	}

	@Test
	void historyMustEndWithTheLearner() {
		List<ChatTurn> history = List.of(new ChatTurn("user", "hi"), new ChatTurn("assistant", "{}"));

		assertThatThrownBy(() -> service.chat(new ChatRequest("s", "beginner", history, null, null, null)))
				.isInstanceOf(IllegalArgumentException.class);
		verifyNoInteractions(gateway);
	}

	// ───────── story ─────────

	@Test
	void storyIsReshapedIntoTheReaderFormat() {
		StoryOutput out = new StoryOutput("고양이", "The Cat", "🐱",
				List.of(new Phrase("고양이가 있어요.", "There is a cat."), new Phrase("귀여워요.", "It's cute.")),
				List.of(new GlossEntry("고양이가", "cat (+ 가)"), new GlossEntry("a=b", "line\nbreak"), new GlossEntry(" ", "skipped")),
				List.of(new QuestionOutput("What is there?", List.of("A cat", "A dog", "A bird"), 7),
						new QuestionOutput("Empty", List.of(), 0)));
		when(gateway.structured(anyString(), any(), eq(StoryOutput.class), eq(Effort.MEDIUM), anyLong())).thenReturn(out);

		GeneratedStory story = service.story(new StoryRequest("elementary", "cats", List.of()));

		assertThat(story.id()).startsWith("ai-");
		assertThat(story.unit()).isEqualTo("ai");
		assertThat(story.level()).isEqualTo(2);
		assertThat(story.generated()).isEqualTo(clock.millis());
		assertThat(story.topic()).isEqualTo("cats");
		assertThat(story.sentences()).containsExactly(List.of("고양이가 있어요.", "There is a cat."), List.of("귀여워요.", "It's cute."));
		// '=' and newlines inside a field would break the reader's "word=meaning" lines, so they are replaced.
		assertThat(story.gloss()).isEqualTo("고양이가=cat (+ 가)\na:b=line break");
		// Out-of-range answer index is clamped; a question with no options is dropped.
		assertThat(story.questions()).hasSize(1);
		assertThat(story.questions().getFirst().a()).isEqualTo(2);
	}

	@Test
	void emptyStoryIsAnError() {
		when(gateway.structured(anyString(), any(), eq(StoryOutput.class), any(), anyLong()))
				.thenReturn(new StoryOutput("t", "t", "x", List.of(), List.of(), List.of()));

		assertThatThrownBy(() -> service.story(new StoryRequest(null, null, null))).isInstanceOf(AiUnavailableException.class);
	}

	@Test
	void storyPromptUsesDefaultsForMissingLevelAndTopic() {
		when(gateway.structured(anyString(), any(), eq(StoryOutput.class), any(), anyLong()))
				.thenReturn(new StoryOutput("t", "t", "x", List.of(new Phrase("a", "b")), null, null));

		GeneratedStory story = service.story(new StoryRequest(null, " ", null));

		assertThat(story.level()).isEqualTo(1);
		assertThat(story.gloss()).isEmpty();
		assertThat(story.questions()).isEmpty();
		verify(gateway).structured(eq(Prompts.STORY_SYSTEM),
				org.mockito.ArgumentMatchers.argThat(m -> m.getFirst().content().contains("everyday life in Korea")),
				eq(StoryOutput.class), eq(Effort.MEDIUM), anyLong());
	}

	// ───────── explain and examples ─────────

	@Test
	void explainSendsTheFocusWord() {
		when(gateway.text(anyString(), any(), any(), anyLong())).thenReturn("저는 = I");

		assertThat(service.explain(new ExplainRequest("저는 학생이에요.", "저는")).text()).isEqualTo("저는 = I");
		verify(gateway).text(eq(Prompts.EXPLAIN_SYSTEM),
				org.mockito.ArgumentMatchers.argThat(m -> m.getFirst().content().contains("Focus on the word: 저는")),
				eq(Effort.LOW), anyLong());
	}

	@Test
	void examplesBecomePairs() {
		when(gateway.structured(contains("teacher"), any(), eq(ExamplesOutput.class), any(), anyLong()))
				.thenReturn(new ExamplesOutput(List.of(new Phrase("저는 학생이에요.", "I am a student."))));

		assertThat(service.examples(new ExamplesRequest("Topic marker", "N + 은/는")).examples())
				.containsExactly(List.of("저는 학생이에요.", "I am a student."));
	}

	@Test
	void levelNumbers() {
		assertThat(AiService.levelNumber("beginner")).isEqualTo(1);
		assertThat(AiService.levelNumber("elementary")).isEqualTo(2);
		assertThat(AiService.levelNumber("intermediate")).isEqualTo(3);
		assertThat(AiService.levelNumber("nonsense")).isEqualTo(1);
	}
}
