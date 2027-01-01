package com.mindlog.services.usermedia;

import com.mindlog.data.dtos.usermedia.UserMediaDTO;
import com.mindlog.data.dtos.usermedia.UserMediaSaveDTO;
import com.mindlog.data.enums.Visibility;
import com.mindlog.data.models.*;
import com.mindlog.support.Works;
import com.mindlog.repositories.*;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.ForbiddenException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.mediatype.MediaTypeService;
import com.mindlog.services.work.WorkService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserMediaServiceTest {

    @Mock private UserMediaRepository repository;
    @Mock private StatusRepository statusRepository;
    @Mock private WorkRepository workRepository;
    @Mock private MediaTypeService mediaTypeService;
    @Mock private WorkService workService;
    @Mock private AuthService authService;

    @InjectMocks
    private UserMediaService service;

    private User user;
    private MediaType mediaType;
    private Status status;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("testuser");

        mediaType = new MediaType();
        mediaType.setId(1L);
        mediaType.setName("Movie");
        mediaType.setIsSystem(true);

        status = new Status();
        status.setId(1L);
        status.setName("Planned");
        status.setIsSystem(true);
    }

    @Test
    void create_shouldReturnDTO_whenValidInput() {
        UserMediaSaveDTO dto = new UserMediaSaveDTO(
                null, "Inception", 1L, 1L, 5, List.of("😍"),
                com.mindlog.data.enums.Recommendation.RECOMMEND,
                null, null, null, "Great movie", null, Visibility.PRIVATE,
                false, null
        );

        UserMedia saved = new UserMedia();
        saved.setId(1L);
        saved.setWork(Works.of("Inception"));
        saved.setUser(user);
        saved.setMediaType(mediaType);
        saved.setStatus(status);
        saved.setRating(5);
        saved.setFeelings(List.of("😍"));
        saved.setVisibility(Visibility.PRIVATE);
        saved.setIsFavorite(false);

        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(mediaType);
        when(statusRepository.findById(1L)).thenReturn(Optional.of(status));
        when(workService.findOrCreate(any(), anyString(), any(), any())).thenReturn(Works.of("Inception"));
        when(repository.save(any(UserMedia.class))).thenReturn(saved);

        UserMediaDTO result = service.create(dto);

        assertThat(result).isNotNull();
        assertThat(result.title()).isEqualTo("Inception");
    }

    @Test
    void delete_shouldThrowForbidden_whenNotOwner() {
        User other = new User();
        other.setId(2L);

        UserMedia media = new UserMedia();
        media.setId(1L);
        media.setUser(other);
        media.setWork(Works.of("Test"));
        media.setMediaType(mediaType);
        media.setStatus(status);
        media.setVisibility(Visibility.PRIVATE);

        when(authService.authenticated()).thenReturn(user);
        when(repository.findById(1L)).thenReturn(Optional.of(media));

        assertThatThrownBy(() -> service.delete(1L))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void create_shouldRejectMediaTypeOwnedByAnotherUser() {
        User other = new User();
        other.setId(2L);
        MediaType foreign = new MediaType();
        foreign.setId(9L);
        foreign.setName("Private type of user 2");
        foreign.setIsSystem(false);
        foreign.setUser(other);

        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(9L, 1L)).thenThrow(new ResourceNotFoundException("Media type not found."));

        assertThatThrownBy(() -> service.create(saveDTO(9L, 1L)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void create_shouldRejectStatusOwnedByAnotherUser() {
        User other = new User();
        other.setId(2L);
        Status foreign = new Status();
        foreign.setId(9L);
        foreign.setName("Private status of user 2");
        foreign.setIsSystem(false);
        foreign.setUser(other);

        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(mediaType);
        when(statusRepository.findById(9L)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> service.create(saveDTO(1L, 9L)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void update_shouldRejectMediaTypeOwnedByAnotherUser() {
        User other = new User();
        other.setId(2L);
        MediaType foreign = new MediaType();
        foreign.setId(9L);
        foreign.setIsSystem(false);
        foreign.setUser(other);

        UserMedia media = new UserMedia();
        media.setId(1L);
        media.setUser(user);
        media.setMediaType(mediaType);
        media.setStatus(status);

        when(authService.authenticated()).thenReturn(user);
        when(repository.findById(1L)).thenReturn(Optional.of(media));
        when(mediaTypeService.findUsable(9L, 1L)).thenThrow(new ResourceNotFoundException("Media type not found."));

        assertThatThrownBy(() -> service.update(1L, saveDTO(9L, 1L)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void create_shouldAcceptOwnCustomMediaType() {
        MediaType own = new MediaType();
        own.setId(5L);
        own.setName("Anime");
        own.setIsSystem(false);
        own.setUser(user);

        UserMedia saved = new UserMedia();
        saved.setId(1L);
        saved.setWork(Works.of("Inception"));
        saved.setUser(user);
        saved.setMediaType(own);
        saved.setStatus(status);
        saved.setVisibility(Visibility.PRIVATE);
        saved.setIsFavorite(false);

        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(5L, 1L)).thenReturn(own);
        when(statusRepository.findById(1L)).thenReturn(Optional.of(status));
        when(workService.findOrCreate(any(), anyString(), any(), any())).thenReturn(Works.of("Inception"));
        when(repository.save(any(UserMedia.class))).thenReturn(saved);

        assertThat(service.create(saveDTO(5L, 1L)).mediaType().name()).isEqualTo("Anime");
    }

    @Test
    void create_shouldRejectWorkFromAnotherMediaType() {
        MediaType otherType = new MediaType();
        otherType.setId(7L);
        otherType.setName("Book");
        otherType.setIsSystem(true);

        Work work = Works.of("Dune");
        work.setMediaType(otherType);

        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(mediaType);
        when(statusRepository.findById(1L)).thenReturn(Optional.of(status));
        when(workRepository.findById(3L)).thenReturn(Optional.of(work));

        UserMediaSaveDTO dto = new UserMediaSaveDTO(
                3L, null, 1L, 1L, null, List.of(),
                null, null, null, null, null, null, Visibility.PRIVATE,
                false, null
        );

        assertThatThrownBy(() -> service.create(dto))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void create_shouldRejectWhenNeitherWorkNorTitleIsGiven() {
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(mediaType);
        when(statusRepository.findById(1L)).thenReturn(Optional.of(status));

        UserMediaSaveDTO dto = new UserMediaSaveDTO(
                null, "   ", 1L, 1L, null, List.of(),
                null, null, null, null, null, null, Visibility.PRIVATE,
                false, null
        );

        assertThatThrownBy(() -> service.create(dto))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any());
    }

    /** O admin mudou o tipo da obra depois que ela entrou na biblioteca: a entrada segue editável. */
    @Test
    void update_shouldSaveTheEntry_whenOnlyTheWorkChangedMediaType() {
        UserMedia media = givenEntryWithWorkOf(anime());
        when(workService.fillMissingNextRelease(media.getWork(), null)).thenReturn(media.getWork());
        when(repository.save(media)).thenReturn(media);

        UserMediaDTO result = service.update(1L, editDTO(1L));

        assertThat(result.rating()).isEqualTo(5);
        assertThat(result.isFavorite()).isTrue();
        assertThat(result.work().id()).isEqualTo(1L);
        assertThat(result.mediaType().id()).isEqualTo(1L);
    }

    /** A tela manda o objeto inteiro: posição apagada no campo chega nula e precisa sair do Top 10. */
    @Test
    void update_shouldClearTheTopRankTheUserErased() {
        UserMedia media = givenEntryWithWorkOf(mediaType);
        media.setIsFavorite(true);
        media.setTopRank(3);
        when(workService.fillMissingNextRelease(media.getWork(), null)).thenReturn(media.getWork());
        when(repository.save(media)).thenReturn(media);

        assertThat(service.update(1L, editDTO(1L)).topRank()).isNull();
    }

    @Test
    void update_shouldRejectAnotherWorkFromAnotherMediaType() {
        givenEntryWithWorkOf(mediaType);
        Work other = Works.of("Naruto");
        other.setId(2L);
        other.setMediaType(anime());
        when(workRepository.findById(2L)).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> service.update(1L, editDTO(2L)))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any());
    }

    /** Trocar o tipo mantendo a obra continua recusado: a obra não é daquele tipo. */
    @Test
    void update_shouldRejectTheSameWork_whenTheEntryChangesMediaType() {
        UserMedia media = givenEntryWithWorkOf(anime());
        media.setMediaType(anime());
        when(workRepository.findById(1L)).thenReturn(Optional.of(media.getWork()));

        assertThatThrownBy(() -> service.update(1L, editDTO(1L)))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any());
    }

    private MediaType anime() {
        MediaType anime = new MediaType();
        anime.setId(3L);
        anime.setName("Anime");
        anime.setIsSystem(true);
        return anime;
    }

    private UserMedia givenEntryWithWorkOf(MediaType workType) {
        Work work = Works.of("Dune");
        work.setMediaType(workType);
        UserMedia media = new UserMedia();
        media.setId(1L);
        media.setUser(user);
        media.setWork(work);
        media.setMediaType(mediaType);
        media.setStatus(status);
        when(authService.authenticated()).thenReturn(user);
        when(repository.findById(1L)).thenReturn(Optional.of(media));
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(mediaType);
        when(statusRepository.findById(1L)).thenReturn(Optional.of(status));
        return media;
    }

    private UserMediaSaveDTO editDTO(Long workId) {
        return new UserMediaSaveDTO(workId, "Dune", 1L, 1L, 5, null, null, null, null, null, null, null,
                Visibility.PRIVATE, true, null);
    }

    private UserMediaSaveDTO saveDTO(Long mediaTypeId, Long statusId) {
        return new UserMediaSaveDTO(
                null, "Inception", mediaTypeId, statusId, null, List.of(),
                null, null, null, null, null, null, Visibility.PRIVATE,
                false, null
        );
    }
}
