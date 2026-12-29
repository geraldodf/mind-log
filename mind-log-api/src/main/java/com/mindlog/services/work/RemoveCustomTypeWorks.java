package com.mindlog.services.work;

import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Esvazia um tipo de mídia personalizado antes de ele ser excluído, sozinho ou com a conta do dono:
 * {@code works.media_type_id} não tem cascata, então uma obra que sobrasse no tipo barraria a
 * exclusão. As entradas do dono naquele tipo já precisam ter saído.
 *
 * <p>Obra que ninguém tem na biblioteca é apagada. A que alguém tem volta ao tipo gravado na entrada:
 * o admin já pôde mover obra para um tipo personalizado, e isso nunca mexeu nas entradas. Com entradas
 * de tipos diferentes, ela vai inteira para um deles (o do sistema com mais entradas) e todas seguem
 * apontando para ela. Da entrada de outra pessoa só muda, no máximo, a obra apontada.
 */
@Slf4j
@Transactional
@Component
@RequiredArgsConstructor
public class RemoveCustomTypeWorks {

    private final WorkRepository workRepository;
    private final UserMediaRepository userMediaRepository;
    private final MergeWorks mergeWorks;

    public void perform(Long mediaTypeId) {
        int deleted = workRepository.deleteUnusedByMediaTypeId(mediaTypeId);
        List<Long> inUse = workRepository.findIdsByMediaTypeId(mediaTypeId);
        inUse.forEach(workId -> returnToEntryType(workId, mediaTypeId));
        log.info("Media type {} emptied: {} works deleted, {} returned to the type of an entry",
                mediaTypeId, deleted, inUse.size());
    }

    private void returnToEntryType(Long workId, Long mediaTypeId) {
        // Só resta entrada gravada no próprio tipo: não há para onde voltar, e o banco recusa a exclusão.
        List<MediaType> types = userMediaRepository.findOtherMediaTypesByWorkId(workId, mediaTypeId);
        if (types.isEmpty()) return;

        MediaType type = types.getFirst();
        Work work = workRepository.findById(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Work not found."));
        workRepository.findByMediaTypeAndCanonicalTitle(type.getId(), work.getCanonicalTitle())
                .ifPresentOrElse(
                        existing -> mergeWorks.perform(work, existing),
                        () -> workRepository.changeMediaType(work, type));
    }
}
