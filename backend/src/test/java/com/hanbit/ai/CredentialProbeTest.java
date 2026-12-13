package com.hanbit.ai;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** {@link CredentialProbe} looks at environment variables and the CLI profile folder, never the network. */
class CredentialProbeTest {

	@TempDir
	Path home;

	@Test
	void apiKeyVariableCounts() {
		assertThat(new CredentialProbe(Map.of("ANTHROPIC_API_KEY", "sk-ant-test"), home).available()).isTrue();
	}

	@Test
	void blankVariablesDoNotCount() {
		assertThat(new CredentialProbe(Map.of("ANTHROPIC_API_KEY", "  "), home).available()).isFalse();
	}

	@Test
	void cliProfileFolderCounts() throws Exception {
		Files.createDirectories(home.resolve(".config/anthropic"));

		assertThat(new CredentialProbe(Map.of(), home).available()).isTrue();
	}

	@Test
	void xdgConfigHomeIsRespected() throws Exception {
		Path xdg = Files.createDirectories(home.resolve("xdg/anthropic")).getParent();

		assertThat(new CredentialProbe(Map.of("XDG_CONFIG_HOME", xdg.toString()), home).available()).isTrue();
	}

	@Test
	void nothingConfigured() {
		assertThat(new CredentialProbe(Map.of(), home).available()).isFalse();
	}
}
