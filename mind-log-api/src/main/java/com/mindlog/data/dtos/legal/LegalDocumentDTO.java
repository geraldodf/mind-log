package com.mindlog.data.dtos.legal;

import com.mindlog.data.enums.LegalDocumentType;

/** Documento completo nos dois idiomas: a tela mostra o do app e troca sem nova chamada. */
public record LegalDocumentDTO(
        LegalDocumentType type,
        String version,
        String titleEn,
        String titlePt,
        String contentEn,
        String contentPt
) {}
