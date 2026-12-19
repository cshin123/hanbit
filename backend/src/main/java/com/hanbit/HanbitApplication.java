package com.hanbit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

import com.hanbit.common.DataDirectory;

/**
 * Entry point of the Hanbit API server.
 *
 * <p>The server has three feature packages, each with its own controller and service:
 * <ul>
 *   <li>{@code com.hanbit.content}: read-only course content loaded from {@code classpath:content/*.json}</li>
 *   <li>{@code com.hanbit.progress}: the learner's progress document, stored in H2 through JPA</li>
 *   <li>{@code com.hanbit.ai}: optional Claude-powered features (chat partner, stories, explanations)</li>
 * </ul>
 * Cross-cutting error handling lives in {@code com.hanbit.common}.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class HanbitApplication {

	public static void main(String[] args) {
		DataDirectory.prepare();
		SpringApplication.run(HanbitApplication.class, args);
	}
}
