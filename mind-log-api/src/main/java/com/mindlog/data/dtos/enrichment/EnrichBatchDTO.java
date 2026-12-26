package com.mindlog.data.dtos.enrichment;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** As obras do lote. O serviço ainda corta no teto por chamada e no limite diário. */
public record EnrichBatchDTO(
        @NotEmpty(message = "At least one work is required")
        @Size(max = 20, message = "At most 20 works per call")
        List<@NotNull Long> workIds
) {}
