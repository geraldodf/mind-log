package com.mindlog.services.catalog;

import com.mindlog.data.dtos.work.WorkMergeResultDTO;
import com.mindlog.data.dtos.work.WorkPartDTO;
import com.mindlog.data.enums.WorkPartKind;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkPart;
import com.mindlog.repositories.CollectionWorkRepository;
import com.mindlog.repositories.MediaCollectionRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.WorkPartRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.collection.MediaCollectionService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.work.MergeWorks;
import com.mindlog.services.work.WorkService;
import com.mindlog.support.Works;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminCatalogServiceTest {

    @Mock private WorkRepository workRepository;
    @Mock private WorkPartRepository partRepository;
    @Mock private CollectionWorkRepository collectionWorkRepository;
    @Mock private MediaCollectionRepository collectionRepository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private WorkService workService;
    @Mock private MediaCollectionService collectionService;

    private AdminCatalogService service;

    @BeforeEach
    void setUp() {
        service = new AdminCatalogService(workRepository, partRepository, collectionRepository, userMediaRepository,
                workService, collectionService,
                new MergeWorks(workRepository, partRepository, collectionWorkRepository, userMediaRepository));
    }

    @Test
    void merge_shouldMoveEntriesAndReportTheUsersLeftWithTwo() {
        givenWorks(1L, 2L);
        when(workRepository.countUsersWithBothWorks(1L, 2L)).thenReturn(3L);
        when(userMediaRepository.repointWork(any(), any())).thenReturn(7);
        when(collectionWorkRepository.repointToWork(any(), any())).thenReturn(1);
        when(partRepository.countByWorkId(2L)).thenReturn(0L);
        when(partRepository.repointToWork(any(), any())).thenReturn(2);

        WorkMergeResultDTO result = service.merge(1L, 2L);

        assertThat(result.keptWorkId()).isEqualTo(2L);
        assertThat(result.movedEntries()).isEqualTo(7);
        assertThat(result.movedCollectionLinks()).isEqualTo(1);
        assertThat(result.movedParts()).isEqualTo(2);
        assertThat(result.usersWithBothWorks()).isEqualTo(3);
        verify(collectionWorkRepository).deleteLinksAlreadyOnTarget(any(), any());
        verify(workRepository).delete(any(Work.class));
    }

    /** Juntar duas listas de temporadas daria números repetidos: a da obra que fica manda. */
    @Test
    void merge_shouldKeepThePartsOfTheWorkThatStays() {
        givenWorks(1L, 2L);
        when(workRepository.countUsersWithBothWorks(1L, 2L)).thenReturn(0L);
        when(partRepository.countByWorkId(2L)).thenReturn(5L);

        WorkMergeResultDTO result = service.merge(1L, 2L);

        assertThat(result.movedParts()).isZero();
        verify(partRepository, never()).repointToWork(any(), any());
    }

    @Test
    void merge_shouldRejectWorksOfDifferentMediaTypes() {
        Work source = work(1L, "Dune", 1L);
        Work target = work(2L, "Dune", 9L);
        when(workRepository.findById(1L)).thenReturn(Optional.of(source));
        when(workRepository.findById(2L)).thenReturn(Optional.of(target));

        assertThatThrownBy(() -> service.merge(1L, 2L))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("work_merge_type"));
        verify(userMediaRepository, never()).repointWork(any(), any());
    }

    @Test
    void merge_shouldRejectMergingAWorkIntoItself() {
        assertThatThrownBy(() -> service.merge(1L, 1L)).isInstanceOf(IllegalArgumentException.class);
        verify(workRepository, never()).delete(any(Work.class));
    }

    @Test
    void deleteWork_shouldRefuseAWorkThatIsInSomeoneLibrary() {
        when(workRepository.findById(1L)).thenReturn(Optional.of(work(1L, "Dune", 1L)));
        when(userMediaRepository.countByWorkId(1L)).thenReturn(4L);

        assertThatThrownBy(() -> service.deleteWork(1L))
                .isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("work_in_use"));
        verify(workRepository, never()).delete(any(Work.class));
    }

    @Test
    void replaceParts_shouldRejectTwoPartsInTheSamePosition() {
        when(workRepository.findById(1L)).thenReturn(Optional.of(work(1L, "Breaking Bad", 1L)));

        assertThatThrownBy(() -> service.replaceParts(1L, List.of(
                new WorkPartDTO(null, WorkPartKind.SEASON, 1, null, null, null),
                new WorkPartDTO(null, WorkPartKind.SEASON, 1, "Again", null, null)
        ))).isInstanceOfSatisfying(FieldValidationException.class,
                        e -> assertThat(e.getCode()).isEqualTo("part_position_in_use"));
        verify(partRepository, never()).saveAll(any());
    }

    @Test
    void replaceParts_shouldSwapTheWholeListAndBlankTheEmptyNames() {
        Work work = work(1L, "Breaking Bad", 1L);
        when(workRepository.findById(1L)).thenReturn(Optional.of(work));
        when(partRepository.findByWorkIdOrderByPositionAsc(1L)).thenReturn(List.of(new WorkPart()));
        when(partRepository.saveAll(any())).thenAnswer(i -> i.getArgument(0));

        List<WorkPartDTO> saved = service.replaceParts(1L, List.of(
                new WorkPartDTO(null, WorkPartKind.SEASON, 1, "   ", LocalDate.of(2008, 1, 20), LocalDate.of(2008, 3, 9)),
                new WorkPartDTO(null, WorkPartKind.SEASON, 2, "Second", null, null)
        ));

        assertThat(saved).hasSize(2);
        assertThat(saved.get(0).name()).isNull();
        assertThat(saved.get(0).startDate()).isEqualTo(LocalDate.of(2008, 1, 20));
        assertThat(saved.get(1).name()).isEqualTo("Second");
        verify(partRepository).deleteAll(any());
    }

    private void givenWorks(Long sourceId, Long targetId) {
        when(workRepository.findById(sourceId)).thenReturn(Optional.of(work(sourceId, "Dune", 1L)));
        when(workRepository.findById(targetId)).thenReturn(Optional.of(work(targetId, "Duna", 1L)));
    }

    private Work work(Long id, String title, Long mediaTypeId) {
        Work work = Works.of(title);
        work.setId(id);
        MediaType type = new MediaType();
        type.setId(mediaTypeId);
        type.setName("Movie");
        work.setMediaType(type);
        return work;
    }
}
