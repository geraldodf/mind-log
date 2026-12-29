package com.mindlog.services.status;

import com.mindlog.data.models.Status;
import com.mindlog.data.models.User;
import com.mindlog.repositories.StatusRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ForbiddenException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StatusServiceTest {

    @Mock private StatusRepository repository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private AuthService authService;

    @InjectMocks
    private StatusService service;

    @Test
    void delete_shouldRemoveAStatusWithoutEntries() {
        Status status = status(2L, false, 7L);
        when(authService.authenticated()).thenReturn(status.getUser());
        when(repository.findById(2L)).thenReturn(Optional.of(status));

        service.delete(2L);

        verify(repository).delete(status);
    }

    @Test
    void delete_shouldRefuseAStatusThatStillHasEntriesOfTheOwner() {
        Status status = status(2L, false, 7L);
        when(authService.authenticated()).thenReturn(status.getUser());
        when(repository.findById(2L)).thenReturn(Optional.of(status));
        when(userMediaRepository.countByUserIdAndStatusId(7L, 2L)).thenReturn(3L);

        assertThatThrownBy(() -> service.delete(2L))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("status_in_use"));
        verify(repository, never()).delete(any(Status.class));
    }

    @Test
    void delete_shouldRefuseASystemStatus() {
        Status status = status(1L, true, 7L);
        when(authService.authenticated()).thenReturn(status.getUser());
        when(repository.findById(1L)).thenReturn(Optional.of(status));

        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(ForbiddenException.class);
        verify(repository, never()).delete(any(Status.class));
    }

    private Status status(Long id, boolean system, Long ownerId) {
        User owner = new User();
        owner.setId(ownerId);
        owner.setUsername("tester");
        Status status = new Status();
        status.setId(id);
        status.setIsSystem(system);
        status.setUser(owner);
        return status;
    }
}
