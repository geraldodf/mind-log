package com.mindlog.services.work;

import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.dtos.work.WorkSaveDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.mediatype.MediaTypeService;
import com.mindlog.support.Works;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkServiceTest {

    @Mock private WorkRepository repository;
    @Mock private MediaTypeService mediaTypeService;
    @Mock private AuthService authService;

    @InjectMocks
    private WorkService service;

    private User user;
    private MediaType movie;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("tester");

        movie = new MediaType();
        movie.setId(1L);
        movie.setName("Movie");
        movie.setIsSystem(true);
    }

    @Test
    void search_shouldNotHitTheDatabase_whenTheTermIsTooShort() {
        assertThat(service.search("a", null, PageRequest.of(0, 10))).isEmpty();
        assertThat(service.search("  ", null, PageRequest.of(0, 10))).isEmpty();
        assertThat(service.search(null, null, PageRequest.of(0, 10))).isEmpty();
        verify(repository, never()).search(anyString(), any(), any());
    }

    @Test
    void findOrCreate_shouldReuseTheWorkWithTheSameName() {
        Work existing = Works.of("Dune");
        when(repository.findByMediaTypeAndCanonicalTitle(1L, "Dune")).thenReturn(Optional.of(existing));

        assertThat(service.findOrCreate(movie, "  Dune  ", null, user)).isSameAs(existing);
        verify(repository, never()).save(any(Work.class));
    }

    @Test
    void findOrCreate_shouldCreateTheWork_whenTheCatalogueDoesNotHaveIt() {
        when(repository.findByMediaTypeAndCanonicalTitle(1L, "Arrival")).thenReturn(Optional.empty());
        when(repository.save(any(Work.class))).thenAnswer(i -> i.getArgument(0));

        Work created = service.findOrCreate(movie, "Arrival", null, user);

        assertThat(created.getCanonicalTitle()).isEqualTo("Arrival");
        assertThat(created.getMediaType()).isSameAs(movie);
        assertThat(created.getCreatedBy()).isSameAs(user);
    }

    @Test
    void fillMissingNextRelease_shouldNotOverwriteWhatIsAlreadyThere() {
        Work work = Works.of("Dune", java.time.LocalDate.of(2026, 1, 1));

        service.fillMissingNextRelease(work, java.time.LocalDate.of(2030, 1, 1));

        assertThat(work.getNextReleaseDate()).isEqualTo(java.time.LocalDate.of(2026, 1, 1));
        verify(repository, never()).save(any(Work.class));
    }

    @Test
    void create_shouldStoreTheTitlesOfEveryLanguage() {
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(movie);
        when(repository.findByMediaTypeAndCanonicalTitle(1L, "Shin Godzilla")).thenReturn(Optional.empty());
        when(repository.save(any(Work.class))).thenAnswer(i -> i.getArgument(0));

        WorkDTO dto = service.create(new WorkSaveDTO(1L, "  Shin Godzilla  ", "ja", 2016, null, List.of(
                new WorkTitleDTO(TitleLanguage.PT_BR, "Shin Godzilla"),
                new WorkTitleDTO(TitleLanguage.JA, "シン・ゴジラ")
        )));

        assertThat(dto.canonicalTitle()).isEqualTo("Shin Godzilla");
        assertThat(dto.releaseYear()).isEqualTo(2016);
        assertThat(dto.titles()).extracting(WorkTitleDTO::language)
                .containsExactly(TitleLanguage.JA, TitleLanguage.PT_BR);
    }

    @Test
    void create_shouldRejectANameAlreadyUsedInTheSameMediaType() {
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(movie);
        when(repository.findByMediaTypeAndCanonicalTitle(1L, "Dune")).thenReturn(Optional.of(Works.of("Dune")));

        assertThatThrownBy(() -> service.create(new WorkSaveDTO(1L, "Dune", null, null, null, null)))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any(Work.class));
    }

    @Test
    void create_shouldRejectTwoNamesInTheSameLanguage() {
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(movie);
        when(repository.findByMediaTypeAndCanonicalTitle(1L, "Dune")).thenReturn(Optional.empty());
        when(repository.save(any(Work.class))).thenAnswer(i -> i.getArgument(0));

        assertThatThrownBy(() -> service.create(new WorkSaveDTO(1L, "Dune", null, null, null, List.of(
                new WorkTitleDTO(TitleLanguage.EN, "Dune"),
                new WorkTitleDTO(TitleLanguage.EN, "Dune Part One")
        )))).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void getById_shouldReportTheWorkAsMissing_whenItDoesNotExist() {
        when(repository.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getById(9L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void update_shouldOnlyMoveTheWorkToASystemType() {
        Work work = Works.of("Dune");
        work.setMediaType(movie);
        when(mediaTypeService.findSystem(9L)).thenThrow(new FieldValidationException("mediaTypeId",
                "media_type_not_system", "A work can only be moved to a system media type."));

        assertThatThrownBy(() -> service.update(work, new WorkSaveDTO(9L, "Dune", null, null, null, null)))
                .isInstanceOf(FieldValidationException.class);
        assertThat(work.getMediaType()).isSameAs(movie);
        verify(repository, never()).save(any(Work.class));
    }

    /** A obra que já está num tipo personalizado continua editável, desde que não troque de tipo. */
    @Test
    void update_shouldEditAWorkThatStaysInItsCustomType() {
        MediaType manga = new MediaType();
        manga.setId(9L);
        manga.setIsSystem(false);
        Work work = Works.of("Bersek");
        work.setMediaType(manga);
        when(repository.findByMediaTypeAndCanonicalTitle(9L, "Berserk")).thenReturn(Optional.empty());

        service.update(work, new WorkSaveDTO(9L, "Berserk", null, null, null, null));

        assertThat(work.getCanonicalTitle()).isEqualTo("Berserk");
        assertThat(work.getMediaType()).isSameAs(manga);
        verify(mediaTypeService, never()).findSystem(any());
    }

    @Test
    void update_shouldRefuseTheNameOfAnotherWorkOfTheType() {
        Work work = Works.of("Duna");
        work.setId(1L);
        work.setMediaType(movie);
        Work other = Works.of("Dune");
        other.setId(2L);
        when(repository.findByMediaTypeAndCanonicalTitle(1L, "Dune")).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> service.update(work, new WorkSaveDTO(1L, "Dune", null, null, null, null)))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("work_name_in_use"));
        verify(repository, never()).save(any(Work.class));
    }

    @Test
    void create_shouldKeepTheWorkInTheChosenMediaType() {
        when(authService.authenticated()).thenReturn(user);
        when(mediaTypeService.findUsable(1L, 1L)).thenReturn(movie);
        when(repository.findByMediaTypeAndCanonicalTitle(anyLong(), anyString())).thenReturn(Optional.empty());
        when(repository.save(any(Work.class))).thenAnswer(i -> i.getArgument(0));

        service.create(new WorkSaveDTO(1L, "Arrival", null, null, null, null));

        ArgumentCaptor<Work> saved = ArgumentCaptor.forClass(Work.class);
        verify(repository, org.mockito.Mockito.atLeastOnce()).save(saved.capture());
        assertThat(saved.getValue().getMediaType()).isSameAs(movie);
    }
}
