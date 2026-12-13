package com.hanbit.progress;

/**
 * Thrown when a client saves on top of a revision that is no longer current, because another tab or device
 * saved first. The API turns it into HTTP 409 with the current document, so the client can decide which copy
 * wins (see {@code syncProgress} in the frontend).
 */
public class ProgressConflictException extends RuntimeException {

	private final transient ProgressDocument current;

	public ProgressConflictException(ProgressDocument current) {
		super("Progress was saved elsewhere (server revision " + current.revision() + ")");
		this.current = current;
	}

	/** The document as it stands on the server. */
	public ProgressDocument getCurrent() {
		return current;
	}
}
