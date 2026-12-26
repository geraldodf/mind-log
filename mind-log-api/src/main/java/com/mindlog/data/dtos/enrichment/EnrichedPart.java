package com.mindlog.data.dtos.enrichment;

import com.mindlog.data.enums.WorkPartKind;

import java.time.LocalDate;

/** Uma temporada, volume ou parte que o modelo devolveu e que passou na validação. */
public record EnrichedPart(
        WorkPartKind kind,
        Integer position,
        String name,
        LocalDate startDate,
        LocalDate endDate
) {}
