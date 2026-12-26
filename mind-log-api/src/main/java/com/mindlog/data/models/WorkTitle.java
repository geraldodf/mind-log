package com.mindlog.data.models;

import com.mindlog.data.enums.TitleLanguage;
import jakarta.persistence.*;
import lombok.*;

/** Nome de uma obra num idioma. Um por idioma e por obra. */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "work_titles")
public class WorkTitle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "work_id", nullable = false)
    private Work work;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TitleLanguage language;

    @Column(nullable = false)
    private String title;
}
