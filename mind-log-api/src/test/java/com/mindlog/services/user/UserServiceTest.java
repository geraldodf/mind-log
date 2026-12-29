package com.mindlog.services.user;

import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.repositories.FollowRepository;
import com.mindlog.repositories.MediaTypeRepository;
import com.mindlog.repositories.RoleRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.UserRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.audit.AuditService;
import com.mindlog.services.work.RemoveCustomTypeWorks;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.modelmapper.ModelMapper;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock private UserRepository repository;
    @Mock private RoleRepository roleRepository;
    @Mock private AuthService authService;
    @Mock private BCryptPasswordEncoder passwordEncoder;
    @Mock private ModelMapper modelMapper;
    @Mock private AuditService auditService;
    @Mock private FollowRepository followRepository;
    @Mock private MediaTypeRepository mediaTypeRepository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private RemoveCustomTypeWorks removeCustomTypeWorks;

    @InjectMocks
    private UserService service;

    /** As entradas saem primeiro, senão as obras do tipo pareceriam estar em uso; a conta, por último. */
    @Test
    void deleteAccount_shouldEmptyEveryCustomTypeBeforeTheUser() {
        User user = user();
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeRepository.findAllByUserId(7L)).thenReturn(List.of(type(11L), type(12L)));

        service.deleteAccount();

        InOrder order = inOrder(userMediaRepository, removeCustomTypeWorks, repository);
        order.verify(userMediaRepository).deleteAllByUserId(7L);
        order.verify(removeCustomTypeWorks).perform(11L);
        order.verify(removeCustomTypeWorks).perform(12L);
        order.verify(repository).delete(user);
    }

    @Test
    void deleteAccount_shouldLeaveTheCatalogueAlone_whenThereIsNoCustomType() {
        User user = user();
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeRepository.findAllByUserId(7L)).thenReturn(List.of());

        service.deleteAccount();

        verify(removeCustomTypeWorks, never()).perform(any());
        verify(repository).delete(user);
    }

    private User user() {
        User user = new User();
        user.setId(7L);
        return user;
    }

    private MediaType type(Long id) {
        MediaType type = new MediaType();
        type.setId(id);
        type.setIsSystem(false);
        return type;
    }
}
