-- Cada chamada ao modelo para preencher os dados de uma obra. É o registro de custo (modelo e
-- tokens), o contador do limite por usuário e a janela de cache: obra enriquecida há pouco não vai
-- ao modelo de novo, porque dado de catálogo quase não muda.
CREATE TABLE work_enrichments
(
    id            BIGSERIAL PRIMARY KEY,
    work_id       BIGINT       NOT NULL,
    requested_by  BIGINT,
    model         VARCHAR(100) NOT NULL,
    input_tokens  BIGINT       NOT NULL DEFAULT 0,
    output_tokens BIGINT       NOT NULL DEFAULT 0,
    created_at    TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (work_id) REFERENCES works (id) ON DELETE CASCADE,
    FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_work_enrichments_work ON work_enrichments (work_id, created_at DESC);
CREATE INDEX idx_work_enrichments_user ON work_enrichments (requested_by, created_at DESC);
