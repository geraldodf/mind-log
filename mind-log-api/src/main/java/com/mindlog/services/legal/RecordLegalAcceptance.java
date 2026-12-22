package com.mindlog.services.legal;

import com.mindlog.data.dtos.legal.AcceptedDocumentDTO;
import com.mindlog.data.enums.LegalDocumentType;
import com.mindlog.data.models.LegalDocument;
import com.mindlog.data.models.User;
import com.mindlog.data.models.UserLegalAcceptance;
import com.mindlog.repositories.LegalDocumentRepository;
import com.mindlog.repositories.UserLegalAcceptanceRepository;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Grava o aceite de um ou mais documentos. Recebe o {@link User}, em vez de buscá-lo na sessão,
 * porque o cadastro chama isto com a conta recém-criada, quando ainda não há sessão.
 */
@Slf4j
@Transactional
@Component
@RequiredArgsConstructor
public class RecordLegalAcceptance {

    private static final String FIELD = "acceptedDocuments";

    private final LegalDocumentRepository legalDocumentRepository;
    private final UserLegalAcceptanceRepository userLegalAcceptanceRepository;

    /** Exige todos os tipos do enum: conta nova não nasce com aceite pela metade. */
    public void requireAllTypes(List<AcceptedDocumentDTO> documents) {
        List<LegalDocumentType> accepted = documents.stream().map(AcceptedDocumentDTO::type).toList();
        if (!accepted.containsAll(List.of(LegalDocumentType.values())))
            throw new FieldValidationException(FIELD, "legal_not_accepted", "Terms of Use and Privacy Policy must be accepted.");
    }

    public void perform(User user, List<AcceptedDocumentDTO> documents, UUID uuid) {
        log.info("perform: {} - User Id: {}", uuid, user.getId());

        for (AcceptedDocumentDTO accepted : documents) {
            LegalDocument document = legalDocumentRepository.findByTypeAndIsCurrentTrue(accepted.type())
                    .orElseThrow(() -> new ResourceNotFoundException("Legal document not found."));

            // Texto republicado com a tela aberta: aceitar a versão antiga já nasceria vencido.
            if (!document.getVersion().equals(accepted.version())) {
                log.warn("Outdated legal document version: {}", uuid);
                throw new FieldValidationException(FIELD, "legal_outdated", "The document was updated. Reload and read the current version.");
            }

            // Reenviar o mesmo aceite não troca a data do primeiro, que é a prova.
            if (userLegalAcceptanceRepository.existsByUserIdAndDocumentId(user.getId(), document.getId())) continue;

            UserLegalAcceptance acceptance = new UserLegalAcceptance();
            acceptance.setUser(user);
            acceptance.setDocument(document);
            acceptance.setAcceptedAt(Instant.now());
            userLegalAcceptanceRepository.save(acceptance);
        }
    }
}
