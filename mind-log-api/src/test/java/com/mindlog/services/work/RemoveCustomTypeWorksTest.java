package com.mindlog.services.work;

import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.support.Works;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RemoveCustomTypeWorksTest {

    private static final Long CUSTOM = 11L;

    @Mock private WorkRepository workRepository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private MergeWorks mergeWorks;

    @InjectMocks
    private RemoveCustomTypeWorks removeCustomTypeWorks;

    private final MediaType book = type(4L);
    private final MediaType anime = type(3L);

    @Test
    void perform_shouldDeleteTheWorksNobodyHas() {
        when(workRepository.findIdsByMediaTypeId(CUSTOM)).thenReturn(List.of());

        removeCustomTypeWorks.perform(CUSTOM);

        verify(workRepository).deleteUnusedByMediaTypeId(CUSTOM);
        verifyNoInteractions(userMediaRepository, mergeWorks);
    }

    @Test
    void perform_shouldReturnTheWorkToTheTypeOfTheOtherPersonsEntry() {
        Work work = givenWorkInUse(book);
        when(workRepository.findByMediaTypeAndCanonicalTitle(4L, "Naruto")).thenReturn(Optional.empty());

        removeCustomTypeWorks.perform(CUSTOM);

        verify(workRepository).changeMediaType(work, book);
        verify(workRepository, never()).delete(any(Work.class));
        verify(mergeWorks, never()).perform(any(), any());
    }

    @Test
    void perform_shouldMergeIntoTheWorkThatAlreadyHasTheName() {
        Work work = givenWorkInUse(book);
        Work existing = Works.of("Naruto");
        existing.setId(2L);
        when(workRepository.findByMediaTypeAndCanonicalTitle(4L, "Naruto")).thenReturn(Optional.of(existing));

        removeCustomTypeWorks.perform(CUSTOM);

        verify(mergeWorks).perform(work, existing);
        verify(workRepository, never()).changeMediaType(any(), any());
    }

    /** Duas pessoas, dois tipos: a obra vai inteira para o primeiro da lista e ninguém muda de obra. */
    @Test
    void perform_shouldKeepASingleWork_whenTheEntriesDisagree() {
        Work work = givenWorkInUse(anime, book);
        when(workRepository.findByMediaTypeAndCanonicalTitle(3L, "Naruto")).thenReturn(Optional.empty());

        removeCustomTypeWorks.perform(CUSTOM);

        verify(workRepository).changeMediaType(work, anime);
        verify(workRepository, never()).save(any(Work.class));
        verify(userMediaRepository, never()).repointWork(any(), any());
    }

    /** Sem outro tipo para onde voltar, nada é tocado: quem recusa a exclusão é o banco. */
    @Test
    void perform_shouldTouchNothing_whenTheEntryIsRecordedInTheTypeItself() {
        when(workRepository.findIdsByMediaTypeId(CUSTOM)).thenReturn(List.of(1L));
        when(userMediaRepository.findOtherMediaTypesByWorkId(1L, CUSTOM)).thenReturn(List.of());

        removeCustomTypeWorks.perform(CUSTOM);

        verify(workRepository, never()).changeMediaType(any(), any());
        verifyNoInteractions(mergeWorks);
    }

    private Work givenWorkInUse(MediaType... entryTypes) {
        Work work = Works.of("Naruto");
        when(workRepository.findIdsByMediaTypeId(CUSTOM)).thenReturn(List.of(1L));
        when(userMediaRepository.findOtherMediaTypesByWorkId(1L, CUSTOM)).thenReturn(List.of(entryTypes));
        when(workRepository.findById(1L)).thenReturn(Optional.of(work));
        return work;
    }

    private static MediaType type(Long id) {
        MediaType type = new MediaType();
        type.setId(id);
        type.setIsSystem(true);
        return type;
    }
}
