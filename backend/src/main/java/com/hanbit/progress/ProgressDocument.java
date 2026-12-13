package com.hanbit.progress;

import java.time.Instant;

import tools.jackson.databind.JsonNode;

/**
 * The progress document as the API returns it.
 *
 * @param data      the learner's progress JSON, or {@code null} when nothing has been saved yet
 * @param revision  the server's revision of the document (0 when nothing has been saved)
 * @param updatedAt when it was last saved, or {@code null} when nothing has been saved
 */
public record ProgressDocument(JsonNode data, long revision, Instant updatedAt) {

	/** The response for a profile that has never saved. */
	public static ProgressDocument empty() {
		return new ProgressDocument(null, 0, null);
	}
}
