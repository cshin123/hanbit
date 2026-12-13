package com.hanbit.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * {@code hanbit.ai.*} settings from {@code application.yml}.
 *
 * @param model   the Claude model used by every AI feature
 * @param enabled master switch; when false the features are hidden even if credentials exist
 */
@ConfigurationProperties(prefix = "hanbit.ai")
public record AiProperties(String model, boolean enabled) {

	public AiProperties {
		if (model == null || model.isBlank()) {
			model = "claude-sonnet-5-5";
		}
	}
}
