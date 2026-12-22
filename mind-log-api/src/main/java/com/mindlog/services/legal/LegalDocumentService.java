package com.mindlog.services.legal;

import com.mindlog.data.dtos.legal.AcceptDocumentsDTO;
import com.mindlog.data.dtos.legal.LegalDocumentDTO;
import com.mindlog.data.dtos.legal.LegalDocumentSummaryDTO;
import com.mindlog.data.enums.LegalDocumentType;
import com.mindlog.repositories.LegalDocumentRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Transactional(readOnly = true)
@Service
@RequiredArgsConstructor
public class LegalDocumentService {

    private final LegalDocumentRepository repo;
    private final AuthService authService;
    private final RecordLegalAcceptance recordLegalAcceptance;

    public List<LegalDocumentSummaryDTO> getCurrent() {
        return repo.findCurrent();
    }

    public LegalDocumentDTO getByType(LegalDocumentType type) {
        return repo.findByTypeAndIsCurrentTrue(type)
                .map(d -> new LegalDocumentDTO(d.getType(), d.getVersion(), d.getTitleEn(), d.getTitlePt(),
                        d.getContentEn(), d.getContentPt()))
                .orElseThrow(() -> new ResourceNotFoundException("Legal document not found."));
    }

    /** O que falta aceitar: conta antiga, conta nascida no Google ou versão nova publicada. */
    public List<LegalDocumentSummaryDTO> getMyPending() {
        return repo.findPendingByUserId(authService.authenticatedId());
    }

    @Transactional
    public void accept(AcceptDocumentsDTO dto) {
        recordLegalAcceptance.perform(authService.authenticated(), dto.documents(), UUID.randomUUID());
    }
}
