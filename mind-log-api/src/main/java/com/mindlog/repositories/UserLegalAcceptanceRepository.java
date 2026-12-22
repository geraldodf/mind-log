package com.mindlog.repositories;

import com.mindlog.data.models.UserLegalAcceptance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserLegalAcceptanceRepository extends JpaRepository<UserLegalAcceptance, Long> {

    boolean existsByUserIdAndDocumentId(Long userId, Long documentId);
}
