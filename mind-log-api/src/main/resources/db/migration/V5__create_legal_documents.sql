-- Terms of Use and Privacy Policy, versioned, and who accepted what.
-- The texts live in the database, not in the web app, because what has to be proven later is the exact text
-- each person accepted, and a file changes under a recorded acceptance on the next deploy.
CREATE TABLE legal_documents
(
    id         BIGSERIAL PRIMARY KEY,
    type       VARCHAR(40)  NOT NULL CHECK (type IN ('TERMS_OF_USE', 'PRIVACY_POLICY')),
    version    VARCHAR(20)  NOT NULL,
    title_en   VARCHAR(255) NOT NULL,
    title_pt   VARCHAR(255) NOT NULL,
    content_en TEXT         NOT NULL,
    content_pt TEXT         NOT NULL,
    is_current BOOLEAN      NOT NULL DEFAULT FALSE,
    UNIQUE (type, version)
);

-- The whole history stays in the table, but there is never more than one current version of each type.
CREATE UNIQUE INDEX uq_legal_documents_current ON legal_documents (type) WHERE is_current;

-- Acceptances leave with the account (ON DELETE CASCADE). No IP address and no browser on purpose.
-- The UNIQUE also serves the hot query, "what has this user already accepted?".
CREATE TABLE user_legal_acceptances
(
    id                BIGSERIAL PRIMARY KEY,
    user_id           BIGINT NOT NULL,
    legal_document_id BIGINT NOT NULL,
    accepted_at       TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    UNIQUE (user_id, legal_document_id),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (legal_document_id) REFERENCES legal_documents (id)
);
