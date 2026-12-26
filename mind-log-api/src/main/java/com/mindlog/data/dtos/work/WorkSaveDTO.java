package com.mindlog.data.dtos.work;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

/**
 * Criação e edição de uma obra do catálogo. Criar é de qualquer usuário; editar, só do admin.
 * Dois nomes no mesmo idioma são recusados: um idioma tem um nome por obra.
 */
public record WorkSaveDTO(
        @NotNull(message = "Media type is required")
        Long mediaTypeId,

        @NotBlank(message = "Title is required")
        @Size(max = 255, message = "Title must not exceed 255 characters")
        String canonicalTitle,

        @Size(max = 10, message = "Original language must not exceed 10 characters")
        String originalLanguage,

        @Min(value = 1800, message = "Release year must be between 1800 and 2200")
        @Max(value = 2200, message = "Release year must be between 1800 and 2200")
        Integer releaseYear,

        LocalDate nextReleaseDate,

        List<@Valid WorkTitleDTO> titles
) {}
