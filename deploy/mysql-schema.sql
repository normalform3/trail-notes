-- Initial schema for a NEW database, reviewed/applied by its operator.
-- Future schema changes require explicit migrations; runtime uses validate.
CREATE TABLE IF NOT EXISTS content_document (
    id BIGINT NOT NULL,
    revision BIGINT,
    payload LONGTEXT,
    PRIMARY KEY (id)
);
