package com.mindlog.data.dtos.work;

import jakarta.validation.constraints.NotNull;

/** A obra que fica. A obra do caminho da chamada é a que some. */
public record WorkMergeDTO(
        @NotNull(message = "The work to keep is required")
        Long targetWorkId
) {}
