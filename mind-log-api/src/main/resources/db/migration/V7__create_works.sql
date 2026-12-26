-- Global catalogue of works. A library entry no longer carries its own title: it points at a work,
-- and the work carries the names. Names are always public, so the same film can be found by its
-- Portuguese, English or Japanese name even when every entry pointing at it is private.
--
-- A work belongs to a media type: the same name under Movie and under Book is two works, and the
-- canonical title is unique inside a type. A remake therefore needs a canonical title of its own
-- until an admin says otherwise; duplicates are merged by hand, not prevented by a wider key.
CREATE TABLE works
(
    id                BIGSERIAL PRIMARY KEY,
    media_type_id     BIGINT       NOT NULL,
    canonical_title   VARCHAR(255) NOT NULL,
    original_language VARCHAR(10),
    release_year      SMALLINT CHECK (release_year BETWEEN 1800 AND 2200),
    next_release_date DATE,
    created_by        BIGINT,
    created_at        TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at        TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (media_type_id) REFERENCES media_types (id),
    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX uq_works_type_canonical_title ON works (media_type_id, lower(canonical_title));
CREATE INDEX idx_works_media_type_id ON works (media_type_id);
CREATE INDEX idx_works_next_release_date ON works (next_release_date);
CREATE INDEX idx_works_canonical_title_trgm ON works USING gin (lower(canonical_title) gin_trgm_ops);


-- One name per language. The canonical title lives on the work itself because it has no language
-- of its own: it is whatever the work is called where it came from.
CREATE TABLE work_titles
(
    id       BIGSERIAL PRIMARY KEY,
    work_id  BIGINT       NOT NULL,
    language VARCHAR(10)  NOT NULL CHECK (language IN ('PT_BR', 'EN', 'JA')),
    title    VARCHAR(255) NOT NULL,
    UNIQUE (work_id, language),
    FOREIGN KEY (work_id) REFERENCES works (id) ON DELETE CASCADE
);

CREATE INDEX idx_work_titles_title_trgm ON work_titles USING gin (lower(title) gin_trgm_ops);


-- ── Migrate the titles already in the library ─────────────────────────────
-- Each distinct title (case and surrounding spaces ignored) inside a media type becomes one work,
-- so the same title tracked by two people now points at the same row. The existing title becomes
-- the canonical name, with no language set. This drops user_media.title and cannot be undone.
ALTER TABLE user_media
    ADD COLUMN work_id BIGINT;

INSERT INTO works (media_type_id, canonical_title, next_release_date, created_at, updated_at)
SELECT media_type_id,
       -- O nome de quem cadastrou primeiro, não o menor da ordenação: com "Dune" e "dune" na mesma
       -- caixa-insensível, MIN() devolveria "dune" e o catálogo nasceria com o nome em minúsculas.
       (array_agg(trim(title) ORDER BY created_at, id))[1],
       MAX(next_release_date),
       NOW(),
       NOW()
FROM user_media
GROUP BY media_type_id, lower(trim(title));

UPDATE user_media m
SET work_id = w.id
FROM works w
WHERE w.media_type_id = m.media_type_id
  AND lower(w.canonical_title) = lower(trim(m.title));

ALTER TABLE user_media
    ALTER COLUMN work_id SET NOT NULL;

ALTER TABLE user_media
    ADD CONSTRAINT fk_user_media_work FOREIGN KEY (work_id) REFERENCES works (id);

CREATE INDEX idx_user_media_work_id ON user_media (work_id);

DROP INDEX idx_user_media_next_release_date;

ALTER TABLE user_media
    DROP COLUMN title;

ALTER TABLE user_media
    DROP COLUMN next_release_date;
