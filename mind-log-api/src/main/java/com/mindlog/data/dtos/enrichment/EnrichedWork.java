package com.mindlog.data.dtos.enrichment;

import com.mindlog.data.dtos.work.WorkTitleDTO;

import java.time.LocalDate;
import java.util.List;

/**
 * O que sobreviveu à validação da resposta do modelo. Cada campo pode vir nulo ou vazio: o que não
 * passou nas regras foi descartado, e o serviço só preenche lacuna com o que está aqui.
 *
 * @param collectionName nome de coleção <b>existente</b> a que a obra pertence; o serviço nunca
 *                       cria coleção a partir disto, só liga a uma que já existe
 */
public record EnrichedWork(
        Integer releaseYear,
        String originalLanguage,
        LocalDate nextReleaseDate,
        List<WorkTitleDTO> titles,
        List<EnrichedPart> parts,
        String collectionName
) {}
