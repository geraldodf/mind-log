package com.mindlog.data.dtos.legal;

import com.mindlog.data.enums.LegalDocumentType;

/** O documento sem o texto: o que o cadastro e o pedido de aceite precisam saber. */
public record LegalDocumentSummaryDTO(LegalDocumentType type, String version) {}
