package com.mindlog.repositories;

import com.mindlog.data.models.WorkEnrichment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;

@Repository
public interface WorkEnrichmentRepository extends JpaRepository<WorkEnrichment, Long> {

    /** O limite por pessoa: quantas obras ela enriqueceu na janela. */
    long countByRequestedByIdAndCreatedAtAfter(Long userId, Instant since);

    /** A janela de cache: se a obra foi enriquecida depois disto, não vai ao modelo de novo. */
    @Query("SELECT COUNT(e) > 0 FROM WorkEnrichment e WHERE e.work.id = :workId AND e.createdAt > :since")
    boolean enrichedRecently(@Param("workId") Long workId, @Param("since") Instant since);
}
