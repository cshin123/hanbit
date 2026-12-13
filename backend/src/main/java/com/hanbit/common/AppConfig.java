package com.hanbit.common;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Small shared beans. */
@Configuration
public class AppConfig {

	/** The system clock, as a bean so tests can substitute a fixed one. */
	@Bean
	public Clock clock() {
		return Clock.systemUTC();
	}
}
