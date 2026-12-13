package com.hanbit.progress;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

/**
 * One learner's saved progress: the same JSON document the original app kept in {@code localStorage}
 * (cards, XP, streak, history, settings, completed lessons, custom words and stories).
 *
 * <p>Storing the document whole, rather than splitting cards and history into tables, is a deliberate
 * trade-off. The client already owns the document's structure, the spaced-repetition scheduler runs in
 * the browser, and a document of a few hundred KB is cheap to replace. The cost is that the server cannot
 * query inside it (for example "cards due today across all users"); see the guide for when to normalise.
 *
 * <p>Two counters guard against lost updates:
 * <ul>
 *   <li>{@link #revision}: the API-level revision. Clients send the revision they started from, and the
 *       service rejects a save when someone else saved in between (HTTP 409).</li>
 *   <li>{@link #lockVersion}: JPA optimistic locking, which catches two saves racing inside the server.</li>
 * </ul>
 */
@Entity
@Table(name = "progress")
public class ProgressEntity {

	/** Profile id. There is one profile, {@code "default"}, until authentication is added. */
	@Id
	@Column(length = 64)
	private String profileId;

	/** The progress document as JSON text. */
	@Lob
	@Column(nullable = false)
	private String data;

	/** Starts at 1 on the first save and goes up by one on every save. 0 means "never saved". */
	@Column(nullable = false)
	private long revision;

	@Column(nullable = false)
	private Instant updatedAt;

	@Version
	private long lockVersion;

	/** Required by JPA. */
	protected ProgressEntity() {
	}

	public ProgressEntity(String profileId) {
		this.profileId = profileId;
	}

	/** Replaces the document and advances the revision. */
	public void replace(String json, Instant now) {
		this.data = json;
		this.revision++;
		this.updatedAt = now;
	}

	public String getProfileId() {
		return profileId;
	}

	public String getData() {
		return data;
	}

	public long getRevision() {
		return revision;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
