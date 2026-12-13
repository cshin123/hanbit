package com.hanbit.ai;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import org.springframework.stereotype.Component;

/**
 * A cheap guess at whether Claude credentials are configured, used only to decide whether to show the AI
 * features. It checks the places the SDK reads from without making an API call: the {@code ANTHROPIC_API_KEY}
 * / {@code ANTHROPIC_AUTH_TOKEN} variables, and the profile folder written by {@code ant auth login}.
 * A wrong guess is harmless: the AI endpoints still report a precise error if the call itself fails.
 */
@Component
public class CredentialProbe {

	private final Map<String, String> env;
	private final Path home;

	public CredentialProbe() {
		this(System.getenv(), Path.of(System.getProperty("user.home")));
	}

	CredentialProbe(Map<String, String> env, Path home) {
		this.env = env;
		this.home = home;
	}

	public boolean available() {
		if (present("ANTHROPIC_API_KEY") || present("ANTHROPIC_AUTH_TOKEN") || present("ANTHROPIC_PROFILE")) {
			return true;
		}
		String configHome = env.getOrDefault("XDG_CONFIG_HOME", home.resolve(".config").toString());
		return Files.isDirectory(Path.of(configHome, "anthropic"));
	}

	private boolean present(String name) {
		String v = env.get(name);
		return v != null && !v.isBlank();
	}
}
