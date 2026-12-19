package com.hanbit.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The app reads the {@code XSRF-TOKEN} cookie before its first POST, so the very first GET must set it.
 *
 * <p>This runs in a fresh application context: Spring Security's {@code csrf()} test helper, used by the other
 * tests, swaps the CSRF token repository in the shared context for a test one that doesn't write cookies.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = ClassMode.BEFORE_CLASS)
class CsrfCookieTest {

	@Autowired
	MockMvc mvc;

	@Test
	void theFirstGetSetsAReadableCsrfCookie() throws Exception {
		mvc.perform(get("/api/auth/me"))
				.andExpect(cookie().exists("XSRF-TOKEN"))
				.andExpect(cookie().httpOnly("XSRF-TOKEN", false));
	}
}
