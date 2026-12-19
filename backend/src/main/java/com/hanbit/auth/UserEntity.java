package com.hanbit.auth;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** An account. The email is stored lower-case; the password only as a hash (see {@link AuthService}). */
@Entity
@Table(name = "users")
public class UserEntity {

	/** A random UUID. Also the id of the user's progress document. */
	@Id
	@Column(length = 36)
	private String id;

	@Column(nullable = false, unique = true, length = 254)
	private String email;

	/** Encoded by Spring's delegating encoder, e.g. {@code {bcrypt}$2a$10$...}. */
	@Column(nullable = false, length = 100)
	private String passwordHash;

	@Column(nullable = false)
	private Instant createdAt;

	/** Required by JPA. */
	protected UserEntity() {
	}

	public UserEntity(String id, String email, String passwordHash, Instant createdAt) {
		this.id = id;
		this.email = email;
		this.passwordHash = passwordHash;
		this.createdAt = createdAt;
	}

	public String getId() {
		return id;
	}

	public String getEmail() {
		return email;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
}
