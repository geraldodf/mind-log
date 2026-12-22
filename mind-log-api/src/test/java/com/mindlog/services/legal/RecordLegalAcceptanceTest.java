package com.mindlog.services.legal;

import com.mindlog.data.dtos.legal.AcceptedDocumentDTO;
import com.mindlog.data.enums.LegalDocumentType;
import com.mindlog.data.models.LegalDocument;
import com.mindlog.data.models.User;
import com.mindlog.data.models.UserLegalAcceptance;
import com.mindlog.repositories.LegalDocumentRepository;
import com.mindlog.repositories.UserLegalAcceptanceRepository;
import com.mindlog.services.exceptions.FieldValidationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RecordLegalAcceptanceTest {

    private static final String CURRENT = "2026-12-22";

    @Mock private LegalDocumentRepository legalDocumentRepository;
    @Mock private UserLegalAcceptanceRepository userLegalAcceptanceRepository;

    @InjectMocks
    private RecordLegalAcceptance recordLegalAcceptance;

    @Test
    void perform_shouldRecordUserDocumentAndDate() {
        givenCurrentTerms();

        recordLegalAcceptance.perform(user(), terms(CURRENT), UUID.randomUUID());

        ArgumentCaptor<UserLegalAcceptance> saved = ArgumentCaptor.forClass(UserLegalAcceptance.class);
        verify(userLegalAcceptanceRepository).save(saved.capture());
        assertThat(saved.getValue().getUser().getId()).isEqualTo(7L);
        assertThat(saved.getValue().getDocument().getVersion()).isEqualTo(CURRENT);
        assertThat(saved.getValue().getAcceptedAt()).isNotNull();
    }

    @Test
    void perform_shouldRefuseAnOutdatedVersion() {
        givenCurrentTerms();

        assertThatThrownBy(() -> recordLegalAcceptance.perform(user(), terms("2026-11-19"), UUID.randomUUID()))
                .isInstanceOfSatisfying(FieldValidationException.class, e -> assertThat(e.getCode()).isEqualTo("legal_outdated"));
        verify(userLegalAcceptanceRepository, never()).save(any());
    }

    @Test
    void perform_shouldKeepTheFirstAcceptance() {
        givenCurrentTerms();
        when(userLegalAcceptanceRepository.existsByUserIdAndDocumentId(7L, 1L)).thenReturn(true);

        recordLegalAcceptance.perform(user(), terms(CURRENT), UUID.randomUUID());

        verify(userLegalAcceptanceRepository, never()).save(any());
    }

    @Test
    void requireAllTypes_shouldRefuseWhenOneDocumentIsMissing() {
        assertThatThrownBy(() -> recordLegalAcceptance.requireAllTypes(terms(CURRENT)))
                .isInstanceOfSatisfying(FieldValidationException.class, e -> assertThat(e.getCode()).isEqualTo("legal_not_accepted"));
    }

    @Test
    void requireAllTypes_shouldPassWithEveryDocument() {
        assertThatCode(() -> recordLegalAcceptance.requireAllTypes(List.of(
                new AcceptedDocumentDTO(LegalDocumentType.TERMS_OF_USE, CURRENT),
                new AcceptedDocumentDTO(LegalDocumentType.PRIVACY_POLICY, CURRENT)))).doesNotThrowAnyException();
    }

    private void givenCurrentTerms() {
        LegalDocument document = new LegalDocument();
        document.setId(1L);
        document.setType(LegalDocumentType.TERMS_OF_USE);
        document.setVersion(CURRENT);
        document.setIsCurrent(true);
        when(legalDocumentRepository.findByTypeAndIsCurrentTrue(LegalDocumentType.TERMS_OF_USE)).thenReturn(Optional.of(document));
    }

    private User user() {
        User user = new User();
        user.setId(7L);
        return user;
    }

    private List<AcceptedDocumentDTO> terms(String version) {
        return List.of(new AcceptedDocumentDTO(LegalDocumentType.TERMS_OF_USE, version));
    }
}
