package com.hanbit.progress;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

/**
 * The learner's progress document.
 *
 * <ul>
 *   <li>{@code GET /api/progress}: the stored document and its revision ({@code data: null, revision: 0} if none)</li>
 *   <li>{@code PUT /api/progress}: replace it; body {@code {data, baseRevision}}. Returns the new revision,
 *       or 409 with the server's current document when {@code baseRevision} is stale.</li>
 * </ul>
 *
 * <p>There is no login yet, so every request uses the {@value #DEFAULT_PROFILE} profile. Adding Spring
 * Security would replace that constant with the authenticated user's id; nothing else here needs to change.
 */
@RestController
@RequestMapping("/api/progress")
public class ProgressController {

	static final String DEFAULT_PROFILE = "default";

	private final ProgressService progress;

	public ProgressController(ProgressService progress) {
		this.progress = progress;
	}

	@GetMapping
	public ProgressDocument get() {
		return progress.load(DEFAULT_PROFILE);
	}

	@PutMapping
	public ProgressDocument put(@Valid @RequestBody SaveProgressRequest request) {
		return progress.save(DEFAULT_PROFILE, request.data(), request.baseRevision());
	}
}
