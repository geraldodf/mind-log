package com.mindlog.data.dtos.enrichment;

import com.mindlog.data.dtos.work.WorkDTO;

import java.util.List;

/**
 * O resultado de um enriquecimento. {@code filled} nomeia os campos que estavam em branco e foram
 * preenchidos; nada que já tinha valor é trocado, então uma obra completa volta com a lista vazia.
 *
 * @param fromCache a obra foi enriquecida há pouco: nada foi ao modelo e nada gastou do limite
 */
public record EnrichmentResultDTO(
        WorkDTO work,
        List<String> filled,
        boolean fromCache
) {}
