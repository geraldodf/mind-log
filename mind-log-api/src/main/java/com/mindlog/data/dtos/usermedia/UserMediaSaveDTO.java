package com.mindlog.data.dtos.usermedia;

import com.mindlog.data.enums.Recommendation;
import com.mindlog.data.enums.Visibility;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;

/**
 * Single DTO for both creating and updating a media entry.
 *
 * <p>A entrada aponta para uma obra do catálogo: mande {@code workId} quando o usuário escolheu
 * uma obra que já existe, ou {@code title} para criar (ou reusar) a obra com esse nome dentro do
 * tipo de mídia. Um dos dois é obrigatório; com os dois, o id ganha.
 */
public record UserMediaSaveDTO(
        Long workId,

        @Size(max = 255, message = "Title must not exceed 255 characters")
        String title,

        @NotNull(message = "Media type is required")
        Long mediaTypeId,

        @NotNull(message = "Status is required")
        Long statusId,

        @Min(value = 1, message = "Rating must be between 1 and 5")
        @Max(value = 5, message = "Rating must be between 1 and 5")
        Integer rating,

        List<String> feelings,

        Recommendation recommendation,

        LocalDate startDate,

        LocalDate endDate,

        /** Só vale quando a obra nasce nesta chamada: numa obra que já existe o dado é global. */
        LocalDate nextReleaseDate,

        String notes,

        String review,

        Visibility visibility,

        Boolean isFavorite,

        @Min(value = 1, message = "Top rank must be between 1 and 10")
        @Max(value = 10, message = "Top rank must be between 1 and 10")
        Integer topRank
) {}
