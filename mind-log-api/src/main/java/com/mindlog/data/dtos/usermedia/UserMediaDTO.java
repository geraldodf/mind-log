package com.mindlog.data.dtos.usermedia;

import com.mindlog.data.dtos.mediatype.MediaTypeDTO;
import com.mindlog.data.dtos.status.StatusDTO;
import com.mindlog.data.dtos.work.WorkSummaryDTO;
import com.mindlog.data.enums.Recommendation;
import com.mindlog.data.enums.Visibility;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record UserMediaDTO(
        Long id,
        Long userId,

        /** A obra do catálogo que a entrada aponta, com os nomes em cada idioma. */
        WorkSummaryDTO work,

        /** Nome canônico da obra. Projeção de {@code work}, para quem só precisa de um rótulo. */
        String title,

        MediaTypeDTO mediaType,
        StatusDTO status,
        Integer rating,
        List<String> feelings,
        Recommendation recommendation,
        LocalDate startDate,
        LocalDate endDate,

        /** Projeção de {@code work}: a data é da obra e vale para todos os usuários. */
        LocalDate nextReleaseDate,

        String notes,
        String review,
        Visibility visibility,
        Boolean isFavorite,
        Integer topRank,
        Integer plannedOrder,
        Instant createdAt,
        Instant updatedAt
) {}
