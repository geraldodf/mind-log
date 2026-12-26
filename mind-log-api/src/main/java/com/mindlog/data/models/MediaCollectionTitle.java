package com.mindlog.data.models;

import com.mindlog.data.enums.TitleLanguage;
import jakarta.persistence.*;
import lombok.*;

/** Nome de uma coleção num idioma. Um por idioma e por coleção. */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "collection_titles")
public class MediaCollectionTitle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collection_id", nullable = false)
    private MediaCollection collection;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TitleLanguage language;

    @Column(nullable = false)
    private String title;
}
