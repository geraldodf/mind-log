package com.mindlog.services.collection;

import com.mindlog.data.dtos.collection.CollectionDTO;
import com.mindlog.data.dtos.collection.CollectionItemDTO;
import com.mindlog.data.dtos.collection.CollectionSaveDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.MediaCollection;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.MediaCollectionRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.support.Works;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MediaCollectionServiceTest {

    @Mock private MediaCollectionRepository repository;
    @Mock private WorkRepository workRepository;
    @Mock private AuthService authService;

    @InjectMocks
    private MediaCollectionService service;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("tester");
    }

    @Test
    void search_shouldNotHitTheDatabase_whenTheTermIsTooShort() {
        assertThat(service.search("a", PageRequest.of(0, 10))).isEmpty();
        verify(repository, never()).search(anyString(), any());
    }

    @Test
    void create_shouldNumberTheWorksInTheOrderTheyCame() {
        when(authService.authenticated()).thenReturn(user);
        when(repository.findByCanonicalName("The Lord of the Rings")).thenReturn(Optional.empty());
        when(workRepository.findById(10L)).thenReturn(Optional.of(work(10L, "The Fellowship of the Ring")));
        when(workRepository.findById(11L)).thenReturn(Optional.of(work(11L, "The Two Towers")));
        when(repository.save(any(MediaCollection.class))).thenAnswer(i -> i.getArgument(0));

        CollectionDTO dto = service.create(new CollectionSaveDTO("The Lord of the Rings",
                List.of(new WorkTitleDTO(TitleLanguage.PT_BR, "O Senhor dos Anéis")), List.of(10L, 11L)));

        assertThat(dto.works()).extracting(CollectionItemDTO::position).containsExactly(1, 2);
        assertThat(dto.works()).extracting(CollectionItemDTO::canonicalTitle)
                .containsExactly("The Fellowship of the Ring", "The Two Towers");
        assertThat(dto.titles()).extracting(WorkTitleDTO::title).containsExactly("O Senhor dos Anéis");
    }

    /** A mesma obra duas vezes na lista entra uma vez só: a posição seguinte não pode ficar vaga. */
    @Test
    void create_shouldKeepARepeatedWorkOnlyOnce() {
        when(authService.authenticated()).thenReturn(user);
        when(repository.findByCanonicalName("Star Wars")).thenReturn(Optional.empty());
        when(workRepository.findById(10L)).thenReturn(Optional.of(work(10L, "A New Hope")));
        when(workRepository.findById(11L)).thenReturn(Optional.of(work(11L, "Rogue One")));
        when(repository.save(any(MediaCollection.class))).thenAnswer(i -> i.getArgument(0));

        CollectionDTO dto = service.create(new CollectionSaveDTO("Star Wars", null, List.of(10L, 11L, 10L)));

        assertThat(dto.works()).extracting(CollectionItemDTO::position).containsExactly(1, 2);
    }

    @Test
    void create_shouldRejectANameAlreadyUsed() {
        when(authService.authenticated()).thenReturn(user);
        when(repository.findByCanonicalName("Star Wars")).thenReturn(Optional.of(new MediaCollection()));

        assertThatThrownBy(() -> service.create(new CollectionSaveDTO("Star Wars", null, null)))
                .isInstanceOf(IllegalArgumentException.class);
        verify(repository, never()).save(any(MediaCollection.class));
    }

    @Test
    void create_shouldRejectTwoNamesInTheSameLanguage() {
        when(authService.authenticated()).thenReturn(user);
        when(repository.findByCanonicalName("Star Wars")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create(new CollectionSaveDTO("Star Wars", List.of(
                new WorkTitleDTO(TitleLanguage.EN, "Star Wars"),
                new WorkTitleDTO(TitleLanguage.EN, "SW")
        ), null))).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void update_shouldRefuseTheNameOfAnotherCollection() {
        MediaCollection other = new MediaCollection();
        other.setId(2L);
        MediaCollection collection = new MediaCollection();
        collection.setId(1L);
        when(repository.findByCanonicalName("Star Wars")).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> service.update(collection, new CollectionSaveDTO("Star Wars", null, null)))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("collection_name_in_use"));
        verify(repository, never()).save(any(MediaCollection.class));
    }

    private Work work(Long id, String title) {
        Work work = Works.of(title);
        work.setId(id);
        MediaType type = new MediaType();
        type.setId(1L);
        type.setName("Movie");
        type.setIsSystem(true);
        work.setMediaType(type);
        return work;
    }
}
