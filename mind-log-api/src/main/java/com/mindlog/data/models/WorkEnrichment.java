package com.mindlog.data.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/**
 * Uma chamada ao modelo para preencher os dados de uma obra. Guarda custo (modelo e tokens), conta
 * o limite por usuário e marca a janela de cache: obra enriquecida há pouco não vai ao modelo de
 * novo, porque dado de catálogo quase não muda.
 */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "work_enrichments")
public class WorkEnrichment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "work_id", nullable = false)
    private Work work;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requested_by")
    private User requestedBy;

    @Column(nullable = false)
    private String model;

    @Column(nullable = false)
    private Long inputTokens = 0L;

    @Column(nullable = false)
    private Long outputTokens = 0L;

    @CreationTimestamp
    private Instant createdAt;
}
