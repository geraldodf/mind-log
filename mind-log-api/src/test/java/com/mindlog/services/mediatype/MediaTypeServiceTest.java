package com.mindlog.services.mediatype;

import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.repositories.MediaTypeRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.work.RemoveCustomTypeWorks;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MediaTypeServiceTest {

    @Mock private MediaTypeRepository repository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private AuthService authService;
    @Mock private RemoveCustomTypeWorks removeCustomTypeWorks;

    @InjectMocks
    private MediaTypeService service;

    @Test
    void findUsable_shouldAcceptASystemType() {
        when(repository.findById(1L)).thenReturn(Optional.of(type(1L, true, null)));

        assertThat(service.findUsable(1L, 7L).getId()).isEqualTo(1L);
    }

    @Test
    void findUsable_shouldAcceptTheUsersOwnType() {
        when(repository.findById(2L)).thenReturn(Optional.of(type(2L, false, 7L)));

        assertThat(service.findUsable(2L, 7L).getId()).isEqualTo(2L);
    }

    /** O tipo de outra pessoa responde como inexistente, para não confirmar que o id existe. */
    @Test
    void findUsable_shouldReportAnotherUsersTypeAsMissing() {
        when(repository.findById(3L)).thenReturn(Optional.of(type(3L, false, 9L)));

        assertThatThrownBy(() -> service.findUsable(3L, 7L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void findUsable_shouldReportAMissingTypeAsMissing() {
        when(repository.findById(4L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findUsable(4L, 7L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void findSystem_shouldAcceptASystemType() {
        when(repository.findById(1L)).thenReturn(Optional.of(type(1L, true, null)));

        assertThat(service.findSystem(1L).getId()).isEqualTo(1L);
    }

    @Test
    void findSystem_shouldRefuseACustomType() {
        when(repository.findById(2L)).thenReturn(Optional.of(type(2L, false, 7L)));

        assertThatThrownBy(() -> service.findSystem(2L))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("media_type_not_system"));
    }

    /** A obra que ficou no tipo barraria a exclusão no banco: ela sai antes do tipo. */
    @Test
    void delete_shouldRemoveTheWorksBeforeTheType() {
        MediaType type = type(2L, false, 7L);
        when(authService.authenticated()).thenReturn(type.getUser());
        when(repository.findById(2L)).thenReturn(Optional.of(type));

        service.delete(2L);

        InOrder order = inOrder(removeCustomTypeWorks, repository);
        order.verify(removeCustomTypeWorks).perform(2L);
        order.verify(repository).delete(type);
    }

    @Test
    void delete_shouldRefuseATypeThatStillHasEntriesOfTheOwner() {
        MediaType type = type(2L, false, 7L);
        when(authService.authenticated()).thenReturn(type.getUser());
        when(repository.findById(2L)).thenReturn(Optional.of(type));
        when(userMediaRepository.countByUserIdAndMediaTypeId(7L, 2L)).thenReturn(3L);

        assertThatThrownBy(() -> service.delete(2L))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("media_type_in_use"));
        verify(removeCustomTypeWorks, never()).perform(any());
        verify(repository, never()).delete(any(MediaType.class));
    }

    private MediaType type(Long id, boolean system, Long ownerId) {
        MediaType type = new MediaType();
        type.setId(id);
        type.setIsSystem(system);
        if (ownerId != null) {
            User owner = new User();
            owner.setId(ownerId);
            type.setUser(owner);
        }
        return type;
    }
}
