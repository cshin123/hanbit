package com.hanbit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Boots the whole application (in-memory database, real content files) and drives the HTTP API through
 * MockMvc. These tests check the wiring that unit tests cannot: JSON (de)serialisation, validation,
 * error mapping and the content files on the classpath.
 *
 * <p>The progress tests share one database and run in order, as one learner's story: first visit, first save,
 * a stale save from a second device. The learner signs up once and reuses the session.
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ApiIntegrationTest {

	@Autowired
	MockMvc mvc;

	private static MockHttpSession session;

	/** The learner's signed-in session, created by signing up on first use. */
	private MockHttpSession session() throws Exception {
		if (session == null) {
			session = (MockHttpSession) mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\":\"story@example.com\",\"password\":\"correct horse\"}"))
					.andExpect(status().isCreated())
					.andReturn().getRequest().getSession();
		}
		return session;
	}

	// ───────── content ─────────

	@Test
	void contentReturnsEveryCollection() throws Exception {
		mvc.perform(get("/api/content"))
				.andExpect(status().isOk())
				.andExpect(header().string("Cache-Control", "no-cache, public"))
				.andExpect(jsonPath("$.units.length()").value(32))
				.andExpect(jsonPath("$.vocab.length()").value(724))
				.andExpect(jsonPath("$.vocab[0].id").value("u1-01"))
				.andExpect(jsonPath("$.grammar.length()").value(17))
				.andExpect(jsonPath("$.stories.length()").value(8))
				.andExpect(jsonPath("$.dialogues.length()").value(8))
				.andExpect(jsonPath("$.hangul.groups").isArray());
	}

	@Test
	void contentIsRevalidatedWithAnEtag() throws Exception {
		String etag = mvc.perform(get("/api/content"))
				.andExpect(status().isOk())
				.andExpect(header().string("Cache-Control", containsString("no-cache")))
				.andReturn().getResponse().getHeader("ETag");
		assertThat(etag).isNotBlank();
		mvc.perform(get("/api/content").header("If-None-Match", etag)).andExpect(status().isNotModified());
		mvc.perform(get("/api/content").header("If-None-Match", "\"old\"")).andExpect(status().isOk());
	}

	@Test
	void singleCollectionAndUnknownCollection() throws Exception {
		mvc.perform(get("/api/content/dialogues"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].nodes.start.choices").isArray());
		mvc.perform(get("/api/content/secrets")).andExpect(status().isNotFound());
	}

	// ───────── progress ─────────

	@Test
	@Order(1)
	void progressIsEmptyOnFirstVisit() throws Exception {
		mvc.perform(get("/api/progress").session(session()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.revision").value(0))
				.andExpect(jsonPath("$.data").doesNotExist());
	}

	@Test
	@Order(2)
	void firstSaveIsStoredAsRevisionOne() throws Exception {
		mvc.perform(put("/api/progress").session(session()).with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"data\":{\"xp\":42,\"cards\":{}},\"baseRevision\":0}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.revision").value(1))
				.andExpect(jsonPath("$.updatedAt").exists());

		mvc.perform(get("/api/progress").session(session()))
				.andExpect(jsonPath("$.revision").value(1))
				.andExpect(jsonPath("$.data.xp").value(42));
	}

	@Test
	@Order(3)
	void staleSaveGets409WithTheServerCopy() throws Exception {
		mvc.perform(put("/api/progress").session(session()).with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"data\":{\"xp\":1},\"baseRevision\":0}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.title").value("Progress conflict"))
				.andExpect(jsonPath("$.current.revision").value(1))
				.andExpect(jsonPath("$.current.data.xp").value(42));
	}

	@Test
	void progressNeedsASignedInUser() throws Exception {
		mvc.perform(get("/api/progress")).andExpect(status().isUnauthorized());
		mvc.perform(put("/api/progress").with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"data\":{},\"baseRevision\":0}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void invalidProgressBodiesGet400() throws Exception {
		// Missing data: fails @NotNull.
		mvc.perform(put("/api/progress").session(session()).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"baseRevision\":0}"))
				.andExpect(status().isBadRequest());
		// Data is an array, not an object.
		mvc.perform(put("/api/progress").session(session()).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"data\":[],\"baseRevision\":0}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Progress data must be a JSON object"));
		// Not JSON at all.
		mvc.perform(put("/api/progress").session(session()).with(csrf()).contentType(MediaType.APPLICATION_JSON).content("not json"))
				.andExpect(status().isBadRequest());
	}

	// ───────── AI ─────────

	@Test
	void aiCallsNeedASignedInUser() throws Exception {
		mvc.perform(post("/api/ai/chat").with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"scenario\":\"cafe\",\"history\":[]}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void aiStatusReportsTheConfiguredModel() throws Exception {
		mvc.perform(get("/api/ai/status"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.model").value("claude-test-model"))
				.andExpect(jsonPath("$.enabled").isBoolean());
	}
}
