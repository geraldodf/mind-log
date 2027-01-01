package com.mindlog.services.collection;

import com.mindlog.data.dtos.collection.CollectionDTO;
import com.mindlog.data.dtos.collection.CollectionItemDTO;
import com.mindlog.data.dtos.collection.CollectionSaveDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.CollectionWork;
import com.mindlog.data.models.MediaCollection;
import com.mindlog.data.models.MediaCollectionTitle;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.MediaCollectionRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Sagas, trilogias e franquias: coleções de obras inteiras, com a ordem delas. Segue a regra do
 * catálogo: qualquer usuário cria, só o admin edita e funde.
 */
@Slf4j
@Transactional(readOnly = true)
@Service
@RequiredArgsConstructor
public class MediaCollectionService {

    /** Mesmo piso da busca de obras: uma letra não é uma busca. */
    private static final int MIN_SEARCH_LENGTH = 2;

    private final MediaCollectionRepository repository;
    private final WorkRepository workRepository;
    private final AuthService authService;

    public Page<CollectionDTO> search(String term, Pageable pageable) {
        String q = term == null ? "" : term.trim();
        if (q.length() < MIN_SEARCH_LENGTH) return Page.empty(pageable);
        return repository.search(q, pageable).map(this::toDTO);
    }

    public CollectionDTO getById(Long id) {
        return repository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Collection not found."));
    }

    @Transactional
    public CollectionDTO create(CollectionSaveDTO dto) {
        User user = authService.authenticated();
        String name = dto.canonicalName().trim();

        if (repository.findByCanonicalName(name).isPresent())
            throw new IllegalArgumentException("A collection with this name already exists.");

        MediaCollection collection = new MediaCollection();
        collection.setCanonicalName(name);
        collection.setCreatedBy(user);
        replaceTitles(collection, dto.titles());
        replaceWorks(collection, dto.workIds());

        collection = repository.save(collection);
        log.info("Collection created: {} ({}) by user {}", collection.getId(), name, user.getUsername());
        return toDTO(collection);
    }

    /**
     * Grava os dados da coleção, incluindo a ordem das obras. Quem chama já checou quem pode
     * (o admin, pelo {@code AdminCatalogService}).
     */
    @Transactional
    public MediaCollection update(MediaCollection collection, CollectionSaveDTO dto) {
        String name = dto.canonicalName().trim();

        repository.findByCanonicalName(name)
                .filter(other -> !other.getId().equals(collection.getId()))
                .ifPresent(other -> {
                    throw new FieldValidationException("canonicalName", "collection_name_in_use",
                            "Another collection already has this name.");
                });

        collection.setCanonicalName(name);
        replaceTitles(collection, dto.titles());
        replaceWorks(collection, dto.workIds());
        return repository.save(collection);
    }

    /** As coleções a que a obra pertence, cada uma com as obras na ordem dela. */
    public List<CollectionDTO> forWork(Work work) {
        return work.getCollections().stream()
                .map(CollectionWork::getCollection)
                .map(this::toDTO)
                .toList();
    }

    public CollectionDTO toDTO(MediaCollection c) {
        return new CollectionDTO(
                c.getId(),
                c.getCanonicalName(),
                c.getTitles().stream()
                        .sorted(Comparator.comparing(t -> t.getLanguage().name()))
                        .map(t -> new WorkTitleDTO(t.getLanguage(), t.getTitle()))
                        .toList(),
                c.getWorks().stream()
                        .sorted(Comparator.comparing(CollectionWork::getPosition))
                        .map(this::toItemDTO)
                        .toList()
        );
    }

    /**
     * Troca a lista de nomes da coleção pela que veio. Um idioma tem um nome por coleção: nome
     * repetido é recusado em vez de o último calado sobrescrever o primeiro.
     */
    private void replaceTitles(MediaCollection collection, List<WorkTitleDTO> titles) {
        collection.getTitles().clear();
        // Os antigos saem antes dos novos: o Hibernate insere antes de apagar e o índice (coleção, idioma) recusaria.
        repository.flush();
        if (titles == null) return;
        Set<TitleLanguage> seen = EnumSet.noneOf(TitleLanguage.class);
        for (WorkTitleDTO t : titles) {
            if (!seen.add(t.language()))
                throw new IllegalArgumentException("A collection has one name per language.");
            MediaCollectionTitle title = new MediaCollectionTitle();
            title.setCollection(collection);
            title.setLanguage(t.language());
            title.setTitle(t.title().trim());
            collection.getTitles().add(title);
        }
    }

    /** A ordem da coleção é a ordem da lista: posição 1..n, obra repetida contada uma vez só. */
    private void replaceWorks(MediaCollection collection, List<Long> workIds) {
        collection.getWorks().clear();
        // Mesmo motivo dos nomes: o índice (coleção, obra) vale no momento de cada inserção.
        repository.flush();
        if (workIds == null) return;
        List<Long> unique = new ArrayList<>(new LinkedHashSet<>(workIds));
        int position = 1;
        for (Long workId : unique) {
            Work work = workRepository.findById(workId)
                    .orElseThrow(() -> new ResourceNotFoundException("Work not found."));
            CollectionWork link = new CollectionWork();
            link.setCollection(collection);
            link.setWork(work);
            link.setPosition(position++);
            collection.getWorks().add(link);
        }
    }

    private CollectionItemDTO toItemDTO(CollectionWork link) {
        Work work = link.getWork();
        return new CollectionItemDTO(
                work.getId(),
                work.getCanonicalTitle(),
                work.getTitles().stream()
                        .sorted(Comparator.comparing(t -> t.getLanguage().name()))
                        .map(t -> new WorkTitleDTO(t.getLanguage(), t.getTitle()))
                        .toList(),
                work.getMediaType().getName(),
                work.getReleaseYear(),
                link.getPosition()
        );
    }
}
