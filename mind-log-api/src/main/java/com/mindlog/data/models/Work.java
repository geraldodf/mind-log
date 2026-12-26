package com.mindlog.data.models;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Obra do catálogo global: o que uma entrada da biblioteca aponta. Os nomes são sempre públicos,
 * mesmo quando toda entrada que aponta para a obra é privada. Dado da obra vale para todos os
 * usuários, por isso quem edita é o admin (ou o enriquecimento por IA), não o dono da entrada.
 */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "works")
public class Work {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "media_type_id", nullable = false)
    private MediaType mediaType;

    /** Nome original da obra, sem idioma declarado. Único dentro do tipo de mídia. */
    @Column(nullable = false)
    private String canonicalTitle;

    private String originalLanguage;

    private Integer releaseYear;

    private LocalDate nextReleaseDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @OneToMany(mappedBy = "work", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    private List<WorkTitle> titles = new ArrayList<>();

    /** Temporadas, volumes ou partes: o histórico da obra. */
    @OneToMany(mappedBy = "work", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @BatchSize(size = 50)
    private List<WorkPart> parts = new ArrayList<>();

    /** As coleções em que a obra está, pela linha de ligação que guarda a posição. */
    @OneToMany(mappedBy = "work")
    @BatchSize(size = 50)
    private List<CollectionWork> collections = new ArrayList<>();

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}
