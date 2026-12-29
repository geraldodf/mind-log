package com.mindlog.repositories;

import com.mindlog.data.dtos.work.WorkAdminDTO;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Work;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkRepository extends JpaRepository<Work, Long> {

    @Query("""
        SELECT w FROM Work w
        WHERE w.mediaType.id = :mediaTypeId
          AND LOWER(w.canonicalTitle) = LOWER(:title)
        """)
    Optional<Work> findByMediaTypeAndCanonicalTitle(@Param("mediaTypeId") Long mediaTypeId,
                                                    @Param("title") String title);

    /**
     * Busca por nome em qualquer idioma de uma vez: o canônico e as traduções. Sem dobra de
     * acento, só de caixa, como o resto da busca do app.
     */
    @Query("""
        SELECT DISTINCT w FROM Work w
        LEFT JOIN w.titles t
        WHERE (:mediaTypeId IS NULL OR w.mediaType.id = :mediaTypeId)
          AND (LOWER(w.canonicalTitle) LIKE LOWER(CONCAT('%', CAST(:term AS string), '%'))
            OR LOWER(t.title)          LIKE LOWER(CONCAT('%', CAST(:term AS string), '%')))
        ORDER BY w.canonicalTitle ASC
        """)
    Page<Work> search(@Param("term") String term, @Param("mediaTypeId") Long mediaTypeId, Pageable pageable);

    /**
     * A lista do admin: a obra com as contagens que denunciam duplicata, numa consulta só. Sem
     * termo devolve o catálogo inteiro, paginado, porque o admin varre em vez de buscar.
     */
    @Query("""
        SELECT DISTINCT new com.mindlog.data.dtos.work.WorkAdminDTO(
                 w.id, w.canonicalTitle, w.mediaType.name, w.releaseYear, w.nextReleaseDate,
                 (SELECT COUNT(m) FROM UserMedia m WHERE m.work = w),
                 (SELECT COUNT(p) FROM WorkPart p WHERE p.work = w),
                 (SELECT COUNT(cw) FROM CollectionWork cw WHERE cw.work = w))
        FROM Work w
        LEFT JOIN w.titles t
        WHERE :term IS NULL
           OR LOWER(w.canonicalTitle) LIKE LOWER(CONCAT('%', CAST(:term AS string), '%'))
           OR LOWER(t.title)          LIKE LOWER(CONCAT('%', CAST(:term AS string), '%'))
        ORDER BY w.canonicalTitle ASC
        """)
    Page<WorkAdminDTO> findForAdmin(@Param("term") String term, Pageable pageable);

    /** Quantos usuários já têm as duas obras: a fusão deixa cada um deles com duas entradas. */
    @Query("""
        SELECT COUNT(DISTINCT a.user.id) FROM UserMedia a, UserMedia b
        WHERE a.user = b.user AND a.work.id = :workId AND b.work.id = :targetWorkId
        """)
    long countUsersWithBothWorks(@Param("workId") Long workId, @Param("targetWorkId") Long targetWorkId);

    @Query("SELECT w.id FROM Work w WHERE w.mediaType.id = :mediaTypeId ORDER BY w.id ASC")
    List<Long> findIdsByMediaTypeId(@Param("mediaTypeId") Long mediaTypeId);

    /** As obras do tipo que não estão em nenhuma biblioteca. Nomes, partes e ligações saem por cascata. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        DELETE FROM Work w
        WHERE w.mediaType.id = :mediaTypeId
          AND NOT EXISTS (SELECT 1 FROM UserMedia m WHERE m.work = w)
        """)
    int deleteUnusedByMediaTypeId(@Param("mediaTypeId") Long mediaTypeId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Work w SET w.mediaType = :mediaType WHERE w = :work")
    int changeMediaType(@Param("work") Work work, @Param("mediaType") MediaType mediaType);
}
