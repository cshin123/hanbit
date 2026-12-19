-- One learner's progress document per profile (see ProgressEntity).
CREATE TABLE progress (
    profile_id   VARCHAR(64)                 NOT NULL PRIMARY KEY,
    data         CHARACTER LARGE OBJECT      NOT NULL,
    revision     BIGINT                      NOT NULL,
    updated_at   TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    lock_version BIGINT                      NOT NULL
);
