package com.mindlog.data.dtos.work;

import java.time.LocalDate;
import java.util.List;

/**
 * A obra como ela viaja dentro de uma entrada da biblioteca: sem o tipo de mídia, que a própria
 * entrada já carrega. A tela escolhe o nome do idioma do usuário e cai no canônico quando falta.
 */
public record WorkSummaryDTO(
        Long id,
        String canonicalTitle,
        Integer releaseYear,
        LocalDate nextReleaseDate,
        List<WorkTitleDTO> titles
) {}
