package com.mindlog.data.models;

import com.mindlog.data.enums.WorkPartKind;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/**
 * Um pedaço de uma obra: a temporada que já passou, o volume de uma saga mantida como uma obra só.
 * Guarda quando foi, que é o histórico que a tela de detalhe mostra. É dado da obra, nunca o
 * progresso do usuário: o progresso continua sendo só o status.
 *
 * <p>O nome não tem tradução de propósito: a tela monta "Temporada 1" pelo i18n a partir do tipo e
 * do número, e só mostra o nome próprio quando a parte tem um.
 */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(name = "work_parts")
public class WorkPart {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "work_id", nullable = false)
    private Work work;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WorkPartKind kind = WorkPartKind.SEASON;

    @Column(nullable = false)
    private Integer position;

    private String name;

    private LocalDate startDate;

    private LocalDate endDate;
}
