package com.mindlog.data.dtos.work;

import com.mindlog.data.dtos.mediatype.MediaTypeDTO;

import java.time.LocalDate;
import java.util.List;

/** A obra do catálogo. Leitura pública: nome, tipo, ano e próximo lançamento valem para todos. */
public record WorkDTO(
        Long id,
        String canonicalTitle,
        MediaTypeDTO mediaType,
        String originalLanguage,
        Integer releaseYear,
        LocalDate nextReleaseDate,
        List<WorkTitleDTO> titles
) {}
