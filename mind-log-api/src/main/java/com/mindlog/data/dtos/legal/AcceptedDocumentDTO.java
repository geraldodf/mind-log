package com.mindlog.data.dtos.legal;

import com.mindlog.data.enums.LegalDocumentType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * Um aceite: o documento e a versão que a pessoa tinha na tela. A versão vem do cliente de
 * propósito: sem ela, um texto republicado com a aba aberta seria aceito sem ter sido lido.
 */
public record AcceptedDocumentDTO(
        @NotNull(message = "Document type is required")
        LegalDocumentType type,

        @NotBlank(message = "Document version is required")
        String version
) {}
