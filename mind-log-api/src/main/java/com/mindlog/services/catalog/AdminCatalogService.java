package com.mindlog.services.catalog;

import com.mindlog.data.dtos.collection.CollectionDTO;
import com.mindlog.data.dtos.collection.CollectionSaveDTO;
import com.mindlog.data.dtos.work.WorkAdminDTO;
import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.dtos.work.WorkMergeResultDTO;
import com.mindlog.data.dtos.work.WorkPartDTO;
import com.mindlog.data.dtos.work.WorkSaveDTO;
import com.mindlog.data.models.MediaCollection;
import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkPart;
import com.mindlog.repositories.CollectionWorkRepository;
import com.mindlog.repositories.MediaCollectionRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.WorkPartRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.collection.MediaCollectionService;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.work.WorkService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * O catálogo pelo lado do admin: corrigir dados da obra, fundir duplicatas, manter as temporadas e
 * as coleções. Criar obra e coleção é de qualquer usuário (ver {@link WorkService} e
 * {@link MediaCollectionService}); editar e fundir é só daqui.
 */
@Slf4j
@Transactional(readOnly = true)
@Service
@RequiredArgsConstructor
public class AdminCatalogService {

    private final WorkRepository workRepository;
    private final WorkPartRepository partRepository;
    private final CollectionWorkRepository collectionWorkRepository;
    private final MediaCollectionRepository collectionRepository;
    private final UserMediaRepository userMediaRepository;
    private final WorkService workService;
    private final MediaCollectionService collectionService;

    public Page<WorkAdminDTO> listWorks(String term, Pageable pageable) {
        String q = term == null || term.isBlank() ? null : term.trim();
        return workRepository.findForAdmin(q, pageable);
    }

    @Transactional
    public WorkDTO updateWork(Long id, WorkSaveDTO dto) {
        Work work = find(id);
        workService.update(work, dto);
        log.info("Work updated by admin: {} ({})", id, work.getCanonicalTitle());
        return workService.toDTO(work);
    }

    /**
     * Apaga uma obra do catálogo. Só a que ninguém usa: apagar uma obra com entradas levaria junto
     * a biblioteca de outras pessoas. Duplicata com entradas se resolve fundindo.
     */
    @Transactional
    public void deleteWork(Long id) {
        Work work = find(id);
        long entries = userMediaRepository.countByWorkId(id);
        if (entries > 0)
            throw new IllegalArgumentException("This work is in " + entries + " libraries. Merge it instead.");
        workRepository.delete(work);
        log.info("Work deleted by admin: {} ({})", id, work.getCanonicalTitle());
    }

    /**
     * Funde duas obras: a do {@code id} some e tudo que apontava para ela passa a apontar para a
     * que fica. Guarda duas coisas de propósito:
     *
     * <ul>
     *   <li>Nenhuma entrada de usuário é apagada. Quem já tinha as duas fica com duas entradas da
     *       mesma obra, e a resposta diz quantos são, porque apagar uma apagaria nota e review.
     *   <li>As temporadas só passam se a obra que fica não tiver nenhuma. Juntar duas listas de
     *       temporadas daria números repetidos, e qual está certa é decisão de quem edita.
     * </ul>
     */
    @Transactional
    public WorkMergeResultDTO merge(Long id, Long targetWorkId) {
        if (id.equals(targetWorkId))
            throw new IllegalArgumentException("Choose a different work to merge into.");

        Work source = find(id);
        Work target = find(targetWorkId);
        if (!source.getMediaType().getId().equals(target.getMediaType().getId()))
            throw new IllegalArgumentException("Both works must be of the same media type.");

        long usersWithBoth = workRepository.countUsersWithBothWorks(id, targetWorkId);
        long movedEntries = userMediaRepository.repointWork(source, target);

        collectionWorkRepository.deleteLinksAlreadyOnTarget(source, target);
        long movedLinks = collectionWorkRepository.repointToWork(source, target);

        long movedParts = partRepository.countByWorkId(targetWorkId) == 0
                ? partRepository.repointToWork(source, target)
                : 0;

        workRepository.delete(find(id));
        log.info("Work {} merged into {} by admin: {} entries, {} collection links, {} parts moved",
                id, targetWorkId, movedEntries, movedLinks, movedParts);
        return new WorkMergeResultDTO(targetWorkId, movedEntries, movedLinks, movedParts, usersWithBoth);
    }

    public List<WorkPartDTO> getParts(Long workId) {
        find(workId);
        return partRepository.findByWorkIdOrderByPositionAsc(workId).stream()
                .map(p -> new WorkPartDTO(p.getId(), p.getKind(), p.getPosition(), p.getName(),
                        p.getStartDate(), p.getEndDate()))
                .toList();
    }

    /** Troca a lista de temporadas pela que veio. Número repetido é recusado: a ordem é a chave. */
    @Transactional
    public List<WorkPartDTO> replaceParts(Long workId, List<WorkPartDTO> parts) {
        Work work = find(workId);
        Set<Integer> seen = new HashSet<>();
        for (WorkPartDTO p : parts)
            if (!seen.add(p.position()))
                throw new IllegalArgumentException("Two parts cannot share the position " + p.position() + ".");

        partRepository.deleteAll(partRepository.findByWorkIdOrderByPositionAsc(workId));
        partRepository.flush();

        List<WorkPart> saved = partRepository.saveAll(parts.stream().map(p -> {
            WorkPart part = new WorkPart();
            part.setWork(work);
            part.setKind(p.kind());
            part.setPosition(p.position());
            part.setName(p.name() == null || p.name().isBlank() ? null : p.name().trim());
            part.setStartDate(p.startDate());
            part.setEndDate(p.endDate());
            return part;
        }).toList());

        log.info("Parts of work {} replaced by admin: {} parts", workId, saved.size());
        return saved.stream()
                .map(p -> new WorkPartDTO(p.getId(), p.getKind(), p.getPosition(), p.getName(),
                        p.getStartDate(), p.getEndDate()))
                .toList();
    }

    public Page<CollectionDTO> listCollections(String term, Pageable pageable) {
        String q = term == null ? "" : term.trim();
        return q.isEmpty()
                ? collectionRepository.findAll(pageable).map(collectionService::toDTO)
                : collectionRepository.search(q, pageable).map(collectionService::toDTO);
    }

    @Transactional
    public CollectionDTO updateCollection(Long id, CollectionSaveDTO dto) {
        MediaCollection collection = collectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Collection not found."));
        collectionService.update(collection, dto);
        log.info("Collection updated by admin: {} ({})", id, collection.getCanonicalName());
        return collectionService.toDTO(collection);
    }

    @Transactional
    public void deleteCollection(Long id) {
        MediaCollection collection = collectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Collection not found."));
        collectionRepository.delete(collection);
        log.info("Collection deleted by admin: {} ({})", id, collection.getCanonicalName());
    }

    private Work find(Long id) {
        return workRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Work not found."));
    }
}
