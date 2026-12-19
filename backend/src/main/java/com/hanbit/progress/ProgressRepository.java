package com.hanbit.progress;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Spring Data repository for {@link ProgressEntity}, keyed by profile id. Spring generates the implementation. */
public interface ProgressRepository extends JpaRepository<ProgressEntity, String> {

	/** Moves a progress document to another profile id. Returns the number of rows moved (0 or 1). */
	@Modifying(clearAutomatically = true)
	@Query(value = "UPDATE progress SET profile_id = :to WHERE profile_id = :from", nativeQuery = true)
	int reassign(@Param("from") String from, @Param("to") String to);
}
