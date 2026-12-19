package com.hanbit.progress;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hanbit.auth.SignedInUser;

import jakarta.validation.Valid;

/**
 * The signed-in learner's progress document.
 *
 * <ul>
 *   <li>{@code GET /api/progress}: the stored document and its revision ({@code data: null, revision: 0} if none)</li>
 *   <li>{@code PUT /api/progress}: replace it; body {@code {data, baseRevision}}. Returns the new revision,
 *       or 409 with the server's current document when {@code baseRevision} is stale.</li>
 * </ul>
 *
 * <p>Each account has its own document, keyed by the account id. Both endpoints need a signed-in user
 * (see {@link com.hanbit.auth.SecurityConfig}).
 */
@RestController
@RequestMapping("/api/progress")
public class ProgressController {

	private final ProgressService progress;

	public ProgressController(ProgressService progress) {
		this.progress = progress;
	}

	@GetMapping
	public ProgressDocument get(@AuthenticationPrincipal SignedInUser user) {
		return progress.load(user.id());
	}

	@PutMapping
	public ProgressDocument put(@AuthenticationPrincipal SignedInUser user, @Valid @RequestBody SaveProgressRequest request) {
		return progress.save(user.id(), request.data(), request.baseRevision());
	}
}
