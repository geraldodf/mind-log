package com.mindlog.data.models;

import com.mindlog.data.enums.LegalDocumentType;
import jakarta.persistence.*;
import lombok.*;

/**
 * Uma versão publicada de um documento legal, nos dois idiomas. A linha nunca é reescrita: redação
 * nova é linha nova, porque o texto apontado por um aceite tem de continuar como estava.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "legal_documents")
public class LegalDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LegalDocumentType type;

    @Column(nullable = false)
    private String version;

    @Column(nullable = false)
    private String titleEn;

    @Column(nullable = false)
    private String titlePt;

    /** HTML pronto para exibir; o front o renderiza com a sanitização do Angular. */
    @Column(columnDefinition = "TEXT", nullable = false)
    private String contentEn;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String contentPt;

    @Column(nullable = false)
    private Boolean isCurrent = false;
}
