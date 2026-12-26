package com.mindlog.data.dtos.work;

import com.mindlog.data.enums.TitleLanguage;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Nome de uma obra num idioma. Serve de resposta e de entrada, daí as restrições. */
public record WorkTitleDTO(
        @NotNull(message = "Language is required")
        TitleLanguage language,

        @NotBlank(message = "Title is required")
        @Size(max = 255, message = "Title must not exceed 255 characters")
        String title
) {}
