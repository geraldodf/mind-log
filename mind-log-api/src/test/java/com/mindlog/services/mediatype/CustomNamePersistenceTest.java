package com.mindlog.services.mediatype;

import com.mindlog.data.dtos.mediatype.MediaTypeCreateDTO;
import com.mindlog.data.dtos.status.StatusCreateDTO;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.repositories.MediaTypeRepository;
import com.mindlog.repositories.StatusRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.UserRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.status.StatusService;
import com.mindlog.services.work.RemoveCustomTypeWorks;
import com.mindlog.support.JpaTestConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Nome repetido entre os próprios, sem diferenciar maiúsculas, como os índices do V1. */
@Transactional
@SpringJUnitConfig(JpaTestConfig.class)
class CustomNamePersistenceTest {

    @Autowired private MediaTypeRepository mediaTypeRepository;
    @Autowired private StatusRepository statusRepository;
    @Autowired private UserMediaRepository userMediaRepository;
    @Autowired private UserRepository userRepository;

    private final AuthService authService = mock(AuthService.class);
    private MediaTypeService mediaTypeService;
    private StatusService statusService;

    @BeforeEach
    void setUp() {
        mediaTypeService = new MediaTypeService(mediaTypeRepository, userMediaRepository, authService,
                mock(RemoveCustomTypeWorks.class));
        statusService = new StatusService(statusRepository, userMediaRepository, authService);
        signIn("names-owner");
    }

    @Test
    void create_shouldRefuseAMediaTypeNameTheUserAlreadyHas() {
        mediaTypeService.create(new MediaTypeCreateDTO("Manga"));

        assertThatThrownBy(() -> mediaTypeService.create(new MediaTypeCreateDTO("  MANGA ")))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("media_type_name_in_use"));
    }

    @Test
    void create_shouldRefuseAStatusNameTheUserAlreadyHas() {
        statusService.create(new StatusCreateDTO("Rewatching"));

        assertThatThrownBy(() -> statusService.create(new StatusCreateDTO("rewatching")))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("status_name_in_use"));
    }

    @Test
    void create_shouldAcceptTheNameOfASystemTypeOrOfAnotherPersonsType() {
        MediaType system = new MediaType();
        system.setName("Movie");
        system.setIsSystem(true);
        mediaTypeRepository.save(system);
        mediaTypeService.create(new MediaTypeCreateDTO("Comic"));
        signIn("names-other");

        assertThat(mediaTypeService.create(new MediaTypeCreateDTO("Comic")).name()).isEqualTo("Comic");
        assertThat(mediaTypeService.create(new MediaTypeCreateDTO("Movie")).name()).isEqualTo("Movie");
    }

    private void signIn(String username) {
        User user = new User();
        user.setUsername(username);
        userRepository.save(user);
        when(authService.authenticated()).thenReturn(user);
    }
}
