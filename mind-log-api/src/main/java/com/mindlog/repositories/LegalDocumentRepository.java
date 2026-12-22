package com.mindlog.repositories;

import com.mindlog.data.dtos.legal.LegalDocumentSummaryDTO;
import com.mindlog.data.enums.LegalDocumentType;
import com.mindlog.data.models.LegalDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LegalDocumentRepository extends JpaRepository<LegalDocument, Long> {

    Optional<LegalDocument> findByTypeAndIsCurrentTrue(LegalDocumentType type);

    /** Versões vigentes, sem carregar os textos. */
    @Query("""
        SELECT new com.mindlog.data.dtos.legal.LegalDocumentSummaryDTO(d.type, d.version)
        FROM LegalDocument d
        WHERE d.isCurrent = true
        ORDER BY d.id ASC
        """)
    List<LegalDocumentSummaryDTO> findCurrent();

    /** Versões vigentes que o usuário ainda não aceitou, sem carregar os textos. */
    @Query("""
        SELECT new com.mindlog.data.dtos.legal.LegalDocumentSummaryDTO(d.type, d.version)
        FROM LegalDocument d
        WHERE d.isCurrent = true
          AND NOT EXISTS (
              SELECT 1 FROM UserLegalAcceptance a WHERE a.document = d AND a.user.id = :userId)
        ORDER BY d.id ASC
        """)
    List<LegalDocumentSummaryDTO> findPendingByUserId(@Param("userId") Long userId);
}
