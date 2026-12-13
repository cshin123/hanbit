package com.hanbit.progress;

import java.time.Clock;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Reads and writes a learner's progress document with a compare-and-set on its revision.
 *
 * <p>The save rule is: a client may replace the document only if it starts from the revision the server
 * currently holds. That turns "two devices edited offline" into an explicit 409 conflict instead of one
 * device silently overwriting the other's study history.
 */
@Service
public class ProgressService {

	private final ProgressRepository repository;
	private final ObjectMapper mapper;
	private final Clock clock;
	private final int maxSize;

	public ProgressService(ProgressRepository repository, ObjectMapper mapper, Clock clock,
			@Value("${hanbit.progress.max-size:2000000}") int maxSize) {
		this.repository = repository;
		this.mapper = mapper;
		this.clock = clock;
		this.maxSize = maxSize;
	}

	/** The stored document for a profile, or {@link ProgressDocument#empty()} if it never saved. */
	@Transactional(readOnly = true)
	public ProgressDocument load(String profileId) {
		return repository.findById(profileId).map(this::toDocument).orElseGet(ProgressDocument::empty);
	}

	/**
	 * Replaces the profile's document.
	 *
	 * @param baseRevision the revision the client's copy is based on
	 * @return the saved document with its new revision
	 * @throws ProgressConflictException if the server's revision differs from {@code baseRevision}
	 * @throws IllegalArgumentException  if {@code data} is not a JSON object or is too large
	 */
	@Transactional
	public ProgressDocument save(String profileId, JsonNode data, long baseRevision) {
		if (data == null || !data.isObject()) {
			throw new IllegalArgumentException("Progress data must be a JSON object");
		}
		String json = mapper.writeValueAsString(data);
		if (json.length() > maxSize) {
			throw new IllegalArgumentException("Progress data is too large (" + json.length() + " > " + maxSize + " characters)");
		}

		ProgressEntity entity = repository.findById(profileId).orElseGet(() -> new ProgressEntity(profileId));
		if (entity.getRevision() != baseRevision) {
			throw new ProgressConflictException(toDocument(entity));
		}
		entity.replace(json, Instant.now(clock));
		return toDocument(repository.save(entity));
	}

	private ProgressDocument toDocument(ProgressEntity entity) {
		if (entity.getData() == null) {
			return ProgressDocument.empty();
		}
		return new ProgressDocument(mapper.readTree(entity.getData()), entity.getRevision(), entity.getUpdatedAt());
	}
}
