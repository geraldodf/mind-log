package com.mindlog.data.models;

import jakarta.persistence.*;
import lombok.*;

/** Uma obra dentro de uma coleção, na posição que a coleção dá a ela. */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "collection_works")
public class CollectionWork {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collection_id", nullable = false)
    private MediaCollection collection;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "work_id", nullable = false)
    private Work work;

    /** Ordem de leitura ou de exibição dentro da coleção, 1..n. */
    @Column(nullable = false)
    private Integer position;
}
