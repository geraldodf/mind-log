package com.mindlog.data.dtos.legal;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record AcceptDocumentsDTO(
        @NotEmpty(message = "At least one document is required")
        List<@Valid @NotNull AcceptedDocumentDTO> documents
) {}
