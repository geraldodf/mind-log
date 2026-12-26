-- Two ways a work relates to time and to other works.
--
-- A collection is a saga, trilogy or franchise: it groups whole works in order, so the detail
-- screen of one film can show the others and where this one sits. It is not scoped by media type,
-- because a franchise spans films, books and games, and the link is many-to-many, because a work
-- belongs in more than one collection (an anthology inside a saga).
CREATE TABLE collections
(
    id             BIGSERIAL PRIMARY KEY,
    canonical_name VARCHAR(255) NOT NULL,
    created_by     BIGINT,
    created_at     TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    updated_at     TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX uq_collections_canonical_name ON collections (lower(canonical_name));
CREATE INDEX idx_collections_name_trgm ON collections USING gin (lower(canonical_name) gin_trgm_ops);

CREATE TABLE collection_titles
(
    id            BIGSERIAL PRIMARY KEY,
    collection_id BIGINT       NOT NULL,
    language      VARCHAR(10)  NOT NULL CHECK (language IN ('PT_BR', 'EN', 'JA')),
    title         VARCHAR(255) NOT NULL,
    UNIQUE (collection_id, language),
    FOREIGN KEY (collection_id) REFERENCES collections (id) ON DELETE CASCADE
);

-- position is the reading or watching order inside the collection, 1..n, and it is the collection's
-- order, not the work's: the same work sits at a different place in another collection.
CREATE TABLE collection_works
(
    id            BIGSERIAL PRIMARY KEY,
    collection_id BIGINT   NOT NULL,
    work_id       BIGINT   NOT NULL,
    position      SMALLINT NOT NULL CHECK (position > 0),
    UNIQUE (collection_id, work_id),
    FOREIGN KEY (collection_id) REFERENCES collections (id) ON DELETE CASCADE,
    FOREIGN KEY (work_id) REFERENCES works (id) ON DELETE CASCADE
);

CREATE INDEX idx_collection_works_work ON collection_works (work_id);
CREATE INDEX idx_collection_works_order ON collection_works (collection_id, position);


-- A part is a piece inside one work: a season that already aired, a volume of a saga kept as one
-- work. It carries when it ran, which is the history the detail screen shows. It is data of the
-- work, never the user's progress: the app still tracks progress by status alone.
--
-- The name has no translation on purpose. The screen builds "Season 1" from the number and the kind
-- through i18n, and shows the proper name only when the part has one ("The Final Season").
CREATE TABLE work_parts
(
    id         BIGSERIAL PRIMARY KEY,
    work_id    BIGINT       NOT NULL,
    kind       VARCHAR(20)  NOT NULL DEFAULT 'SEASON' CHECK (kind IN ('SEASON', 'VOLUME', 'PART')),
    position   SMALLINT     NOT NULL CHECK (position > 0),
    name       VARCHAR(255),
    start_date DATE,
    end_date   DATE,
    UNIQUE (work_id, position),
    FOREIGN KEY (work_id) REFERENCES works (id) ON DELETE CASCADE
);

CREATE INDEX idx_work_parts_order ON work_parts (work_id, position);
