package com.mindlog.repositories;

import com.mindlog.data.models.Work;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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

    @Query("""
        SELECT w FROM Work w
        WHERE :term IS NULL
           OR LOWER(w.canonicalTitle) LIKE LOWER(CONCAT('%', CAST(:term AS string), '%'))
        ORDER BY w.canonicalTitle ASC
        """)
    Page<Work> findAllFiltered(@Param("term") String term, Pageable pageable);
}
