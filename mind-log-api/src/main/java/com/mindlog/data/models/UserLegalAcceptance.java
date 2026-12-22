package com.mindlog.data.models;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/** O aceite de uma pessoa a uma versão específica de um documento: quem, o quê e quando, nada além disso. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_legal_acceptances")
public class UserLegalAcceptance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "legal_document_id", nullable = false)
    private LegalDocument document;

    @Column(nullable = false)
    private Instant acceptedAt;
}
