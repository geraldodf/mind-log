package com.mindlog.services.user;

import com.mindlog.data.dtos.legal.AcceptedDocumentDTO;
import com.mindlog.data.dtos.user.UserSelfRegisterDTO;
import com.mindlog.data.enums.LegalDocumentType;
import com.mindlog.data.models.Role;
import com.mindlog.repositories.RoleRepository;
import com.mindlog.repositories.UserRepository;
import com.mindlog.services.audit.AuditService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.legal.RecordLegalAcceptance;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RegisterUserTest {

    private static final List<AcceptedDocumentDTO> ACCEPTED = List.of(
            new AcceptedDocumentDTO(LegalDocumentType.TERMS_OF_USE, "2026-12-22"),
            new AcceptedDocumentDTO(LegalDocumentType.PRIVACY_POLICY, "2026-12-22"));

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private BCryptPasswordEncoder passwordEncoder;
    @Mock private CheckAvailabilityEmail checkAvailabilityEmail;
    @Mock private CheckAvailabilityUsername checkAvailabilityUsername;
    @Mock private AuditService auditService;
    @Mock private RecordLegalAcceptance recordLegalAcceptance;

    @InjectMocks
    private RegisterUser registerUser;

    @Test
    void perform_shouldRecordTheAcceptanceOfTheNewAccount() {
        when(checkAvailabilityEmail.perform("ana@example.test")).thenReturn(true);
        when(checkAvailabilityUsername.perform("ana.lima")).thenReturn(true);
        when(roleRepository.findByAuthority("ROLE_USER")).thenReturn(Optional.of(new Role()));

        registerUser.perform(dto(ACCEPTED), UUID.randomUUID());

        verify(userRepository).save(argThat(user -> user.getUsername().equals("ana.lima")));
        verify(recordLegalAcceptance).perform(argThat(user -> user.getUsername().equals("ana.lima")), eq(ACCEPTED), any(UUID.class));
    }

    @Test
    void perform_shouldNotCreateTheAccountWithoutEveryAcceptance() {
        doThrow(new FieldValidationException("acceptedDocuments", "legal_not_accepted", "Must be accepted."))
                .when(recordLegalAcceptance).requireAllTypes(any());

        assertThatThrownBy(() -> registerUser.perform(dto(ACCEPTED.subList(0, 1)), UUID.randomUUID()))
                .isInstanceOf(FieldValidationException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    void dto_shouldBeInvalidWithoutAcceptance() {
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            assertThat(factory.getValidator().validate(dto(null)))
                    .singleElement().satisfies(v -> assertThat(v.getPropertyPath()).hasToString("acceptedDocuments"));
            assertThat(factory.getValidator().validate(dto(List.of()))).hasSize(1);
            assertThat(factory.getValidator().validate(dto(ACCEPTED))).isEmpty();
        }
    }

    private UserSelfRegisterDTO dto(List<AcceptedDocumentDTO> acceptedDocuments) {
        return new UserSelfRegisterDTO("Ana Lima", "ana.lima", "ana@example.test", "a-password-1", acceptedDocuments);
    }
}
