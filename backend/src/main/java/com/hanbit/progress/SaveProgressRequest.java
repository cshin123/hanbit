package com.hanbit.progress;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import tools.jackson.databind.JsonNode;

/**
 * Body of {@code PUT /api/progress}.
 *
 * @param data         the full progress document to store; must be a JSON object
 * @param baseRevision the revision the client last read or wrote; 0 when the client has never synced
 */
public record SaveProgressRequest(@NotNull JsonNode data, @PositiveOrZero long baseRevision) {
}
