package com.hanbit.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Sign-up, sign-in and sign-out through the real security filter chain, plus the protections around them:
 * CSRF, per-account progress, and generic error messages.
 */
@SpringBootTest
@AutoConfigureMockMvc
class AuthIntegrationTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	UserRepository users;

	private static String email() {
		return "u" + UUID.randomUUID().toString().substring(0, 8) + "@Example.com";
	}

	private ResultActions register(String email, String password) throws Exception {
		return mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
	}

	private ResultActions login(String email, String password) throws Exception {
		return mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
	}

	@Test
	void signUpSignsInAndStoresOnlyAHash() throws Exception {
		String email = email();
		MockHttpSession session = (MockHttpSession) register(email, "correct horse")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.email").value(email.toLowerCase()))
				.andReturn().getRequest().getSession();

		mvc.perform(get("/api/auth/me").session(session)).andExpect(jsonPath("$.email").value(email.toLowerCase()));
		String hash = users.findByEmail(email.toLowerCase()).orElseThrow().getPasswordHash();
		assertThat(hash).startsWith("{bcrypt}").doesNotContain("correct horse");
	}

	@Test
	void meIs401WhenSignedOut() throws Exception {
		mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
	}

	@Test
	void signInIsCaseInsensitiveAndSignOutEndsTheSession() throws Exception {
		String email = email();
		register(email, "correct horse").andExpect(status().isCreated());

		MockHttpSession session = (MockHttpSession) login(email.toUpperCase(), "correct horse")
				.andExpect(status().isOk())
				.andReturn().getRequest().getSession();
		mvc.perform(get("/api/progress").session(session)).andExpect(status().isOk());

		mvc.perform(post("/api/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
		mvc.perform(get("/api/progress").session(session)).andExpect(status().isUnauthorized());
	}

	@Test
	void wrongPasswordAndUnknownEmailGetTheSameMessage() throws Exception {
		String email = email();
		register(email, "correct horse").andExpect(status().isCreated());
		login(email, "wrong password").andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.detail").value("Wrong email or password."));
		login(email(), "correct horse").andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.detail").value("Wrong email or password."));
	}

	@Test
	void repeatedFailuresLockTheEmailOut() throws Exception {
		String email = email();
		register(email, "correct horse").andExpect(status().isCreated());
		for (int i = 0; i < AuthService.MAX_FAILURES; i++) login(email, "nope nope").andExpect(status().isUnauthorized());
		login(email, "correct horse").andExpect(status().isTooManyRequests());
	}

	@Test
	void duplicateEmailAndWeakPasswordAreRefused() throws Exception {
		String email = email();
		register(email, "correct horse").andExpect(status().isCreated());
		register(email.toUpperCase(), "another one").andExpect(status().isConflict())
				.andExpect(jsonPath("$.detail").value("An account with that email already exists. Sign in instead."));
		register(email(), "short").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Use a password of 8 to 128 characters."));
		register("not-an-email", "correct horse").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("That doesn't look like an email address."));
	}

	@Test
	void writesWithoutTheCsrfTokenAreRejected() throws Exception {
		mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + email() + "\",\"password\":\"correct horse\"}"))
				.andExpect(status().isForbidden());
	}

	@Test
	void eachAccountHasItsOwnProgress() throws Exception {
		MockHttpSession a = (MockHttpSession) register(email(), "correct horse").andReturn().getRequest().getSession();
		MockHttpSession b = (MockHttpSession) register(email(), "correct horse").andReturn().getRequest().getSession();

		mvc.perform(put("/api/progress").session(a).with(csrf()).contentType(MediaType.APPLICATION_JSON)
				.content("{\"data\":{\"xp\":5},\"baseRevision\":0}")).andExpect(status().isOk());
		mvc.perform(get("/api/progress").session(b))
				.andExpect(jsonPath("$.revision").value(0))
				.andExpect(jsonPath("$.data").doesNotExist());
		mvc.perform(get("/api/progress").session(a)).andExpect(jsonPath("$.data.xp").value(5));
	}
}
