package com.mindlog.services.work;

import com.mindlog.data.dtos.work.WorkMergeResultDTO;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.CollectionWorkRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.WorkPartRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Funde duas obras: a {@code source} some e tudo que apontava para ela passa a apontar para a
 * {@code target}. Quem chama já conferiu se as duas podem ser fundidas. Guarda duas coisas de
 * propósito:
 *
 * <ul>
 *   <li>Nenhuma entrada de usuário é apagada. Quem já tinha as duas fica com duas entradas da
 *       mesma obra, e a resposta diz quantos são, porque apagar uma apagaria nota e review.
 *   <li>As temporadas só passam se a obra que fica não tiver nenhuma. Juntar duas listas de
 *       temporadas daria números repetidos, e qual está certa é decisão de quem edita.
 * </ul>
 */
@Transactional
@Component
@RequiredArgsConstructor
public class MergeWorks {

    private final WorkRepository workRepository;
    private final WorkPartRepository partRepository;
    private final CollectionWorkRepository collectionWorkRepository;
    private final UserMediaRepository userMediaRepository;

    public WorkMergeResultDTO perform(Work source, Work target) {
        long usersWithBoth = workRepository.countUsersWithBothWorks(source.getId(), target.getId());
        long movedEntries = userMediaRepository.repointWork(source, target);

        collectionWorkRepository.deleteLinksAlreadyOnTarget(source, target);
        long movedLinks = collectionWorkRepository.repointToWork(source, target);

        long movedParts = partRepository.countByWorkId(target.getId()) == 0
                ? partRepository.repointToWork(source, target)
                : 0;

        // As consultas acima limpam o contexto: a obra é lida de novo antes de apagar.
        workRepository.delete(workRepository.findById(source.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Work not found.")));
        return new WorkMergeResultDTO(target.getId(), movedEntries, movedLinks, movedParts, usersWithBoth);
    }
}
