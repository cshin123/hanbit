package com.hanbit.auth;

import java.io.IOException;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Who may call what, and how sign-in state is kept.
 *
 * <ul>
 *   <li><b>Public:</b> the static app, course content, {@code /api/ai/status} and {@code /api/auth/**}.</li>
 *   <li><b>Signed in:</b> everything else under {@code /api}, so progress and the paid AI calls need an account.
 *       Unauthenticated calls get a plain 401 rather than a redirect to a login page.</li>
 *   <li><b>Sessions:</b> the signed-in account lives in the server session ({@code JSESSIONID} cookie,
 *       HTTP-only). Sessions are kept in memory, so restarting the server signs everyone out.</li>
 *   <li><b>CSRF:</b> the single-page-app setup. The server sets an {@code XSRF-TOKEN} cookie the app can read,
 *       and every POST/PUT/DELETE must echo it in an {@code X-XSRF-TOKEN} header.</li>
 * </ul>
 */
@Configuration
public class SecurityConfig {

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http, SecurityContextRepository contextRepository)
			throws Exception {
		http.csrf(csrf -> csrf.spa())
				.addFilterAfter(new CsrfCookieFilter(), CsrfFilter.class)
				.securityContext(sc -> sc.securityContextRepository(contextRepository))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers("/api/auth/**", "/api/content", "/api/content/**", "/api/ai/status").permitAll()
						.requestMatchers("/api/**").authenticated()
						.anyRequest().permitAll())
				.exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
				.logout(logout -> logout.logoutUrl("/api/auth/logout")
						.logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
				.formLogin(AbstractHttpConfigurer::disable)
				.httpBasic(AbstractHttpConfigurer::disable)
				.requestCache(AbstractHttpConfigurer::disable);
		return http.build();
	}

	/** Stores the signed-in account in the HTTP session; shared by the filter chain and {@link AuthController}. */
	@Bean
	public SecurityContextRepository securityContextRepository() {
		return new HttpSessionSecurityContextRepository();
	}

	/** BCrypt for new passwords, with the algorithm recorded in the hash so it can be upgraded later. */
	@Bean
	public PasswordEncoder passwordEncoder() {
		return PasswordEncoderFactories.createDelegatingPasswordEncoder();
	}

	/**
	 * Checks an email and password against the stored hash. For an unknown email it still spends the time of
	 * a hash check, so response times don't reveal which emails have accounts.
	 */
	@Bean
	public AuthenticationManager authenticationManager(AuthService users, PasswordEncoder encoder) {
		DaoAuthenticationProvider provider = new DaoAuthenticationProvider(users);
		provider.setPasswordEncoder(encoder);
		return new ProviderManager(provider);
	}

	/** Makes sure the {@code XSRF-TOKEN} cookie is sent on every response, including the very first GET. */
	static final class CsrfCookieFilter extends OncePerRequestFilter {
		@Override
		protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
				throws ServletException, IOException {
			CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
			if (token != null) token.getToken();
			chain.doFilter(request, response);
		}
	}
}
