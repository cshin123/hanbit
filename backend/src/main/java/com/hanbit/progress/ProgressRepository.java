package com.hanbit.progress;

import org.springframework.data.jpa.repository.JpaRepository;

/** Spring Data repository for {@link ProgressEntity}, keyed by profile id. Spring generates the implementation. */
public interface ProgressRepository extends JpaRepository<ProgressEntity, String> {
}
