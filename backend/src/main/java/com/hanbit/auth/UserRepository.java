package com.hanbit.auth;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/** Spring Data repository for accounts. */
public interface UserRepository extends JpaRepository<UserEntity, String> {

	/** Looks up an account by its lower-case email. */
	Optional<UserEntity> findByEmail(String email);

	boolean existsByEmail(String email);
}
