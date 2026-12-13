package com.hanbit.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/**
 * Tests {@link ProgressService} against a real (in-memory H2) database through the JPA test slice, so the
 * entity mapping, revision counter and conflict rule are exercised together.
 */
@DataJpaTest
@Import({ ProgressService.class, ProgressServiceTest.Beans.class })
class ProgressServiceTest {

	static final Instant NOW = Instant.parse("2026-12-12T10:00:00Z");

	@TestConfiguration
	static class Beans {
		@Bean
		ObjectMapper objectMapper() {
			return JsonMapper.builder().build();
		}

		@Bean
		Clock clock() {
			return Clock.fixed(NOW, ZoneOffset.UTC);
		}
	}

	@Autowired
	ProgressService service;

	@Autowired
	ObjectMapper mapper;

	private JsonNode json(String s) {
		return mapper.readTree(s);
	}

	@Test
	void loadReturnsEmptyDocumentWhenNothingSaved() {
		ProgressDocument doc = service.load("nobody");

		assertThat(doc.data()).isNull();
		assertThat(doc.revision()).isZero();
		assertThat(doc.updatedAt()).isNull();
	}

	@Test
	void firstSaveFromRevisionZeroCreatesRevisionOne() {
		ProgressDocument saved = service.save("p1", json("{\"xp\":10}"), 0);

		assertThat(saved.revision()).isEqualTo(1);
		assertThat(saved.updatedAt()).isEqualTo(NOW);
		assertThat(saved.data().get("xp").asInt()).isEqualTo(10);
	}

	@Test
	void eachSaveAdvancesTheRevisionAndReplacesTheDocument() {
		service.save("p2", json("{\"xp\":1}"), 0);
		service.save("p2", json("{\"xp\":2}"), 1);

		ProgressDocument loaded = service.load("p2");
		assertThat(loaded.revision()).isEqualTo(2);
		assertThat(loaded.data().get("xp").asInt()).isEqualTo(2);
	}

	@Test
	void staleBaseRevisionIsRejectedWithTheCurrentDocument() {
		service.save("p3", json("{\"xp\":5}"), 0);

		// A second device that never synced still thinks the revision is 0.
		assertThatThrownBy(() -> service.save("p3", json("{\"xp\":99}"), 0))
				.isInstanceOf(ProgressConflictException.class)
				.satisfies(e -> {
					ProgressDocument current = ((ProgressConflictException) e).getCurrent();
					assertThat(current.revision()).isEqualTo(1);
					assertThat(current.data().get("xp").asInt()).isEqualTo(5);
				});
		// The stored copy is unchanged.
		assertThat(service.load("p3").data().get("xp").asInt()).isEqualTo(5);
	}

	@Test
	void savingFromARevisionAheadOfTheServerIsAlsoAConflict() {
		assertThatThrownBy(() -> service.save("p4", json("{}"), 7)).isInstanceOf(ProgressConflictException.class);
	}

	@Test
	void rejectsDataThatIsNotAJsonObject() {
		assertThatThrownBy(() -> service.save("p5", json("[1,2,3]"), 0))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("JSON object");
	}

	@Test
	void rejectsDocumentsOverTheSizeLimit() {
		// src/test/resources/application.yml sets hanbit.progress.max-size to 5000.
		String big = "{\"notes\":\"" + "x".repeat(6000) + "\"}";

		assertThatThrownBy(() -> service.save("p6", json(big), 0))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("too large");
	}
}
