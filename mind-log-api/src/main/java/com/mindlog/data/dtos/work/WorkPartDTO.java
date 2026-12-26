package com.mindlog.data.dtos.work;

import com.mindlog.data.enums.WorkPartKind;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

/**
 * Temporada, volume ou parte de uma obra, com quando foi. Serve de resposta e de entrada.
 * O nome é opcional e não tem tradução: a tela monta "Temporada 1" pelo tipo e pelo número.
 */
public record WorkPartDTO(
        Long id,

        @NotNull(message = "Kind is required")
        WorkPartKind kind,

        @NotNull(message = "Position is required")
        @Min(value = 1, message = "Position must be 1 or more")
        @Max(value = 999, message = "Position must be 999 or less")
        Integer position,

        @Size(max = 255, message = "Name must not exceed 255 characters")
        String name,

        LocalDate startDate,

        LocalDate endDate
) {}
