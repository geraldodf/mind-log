package com.mindlog.repositories;

import com.mindlog.data.models.MediaCollection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface MediaCollectionRepository extends JpaRepository<MediaCollection, Long> {

    @Query("SELECT c FROM MediaCollection c WHERE LOWER(c.canonicalName) = LOWER(:name)")
    Optional<MediaCollection> findByCanonicalName(@Param("name") String name);

    /** Busca por nome em qualquer idioma, como a das obras. */
    @Query("""
        SELECT DISTINCT c FROM MediaCollection c
        LEFT JOIN c.titles t
        WHERE LOWER(c.canonicalName) LIKE LOWER(CONCAT('%', CAST(:term AS string), '%'))
           OR LOWER(t.title)         LIKE LOWER(CONCAT('%', CAST(:term AS string), '%'))
        ORDER BY c.canonicalName ASC
        """)
    Page<MediaCollection> search(@Param("term") String term, Pageable pageable);
}
