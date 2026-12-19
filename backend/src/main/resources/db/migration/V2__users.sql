-- Accounts. Progress rows are keyed by the user's id (progress.profile_id).
CREATE TABLE users (
    id            VARCHAR(36)                 NOT NULL PRIMARY KEY,
    email         VARCHAR(254)                NOT NULL,
    password_hash VARCHAR(100)                NOT NULL,
    created_at    TIMESTAMP(6) WITH TIME ZONE NOT NULL,
    CONSTRAINT users_email_unique UNIQUE (email)
);
