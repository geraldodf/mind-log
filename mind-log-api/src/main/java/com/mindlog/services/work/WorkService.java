package com.mindlog.services.work;

import com.mindlog.data.dtos.mediatype.MediaTypeDTO;
import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.dtos.work.WorkDetailDTO;
import com.mindlog.data.dtos.work.WorkPartDTO;
import com.mindlog.data.dtos.work.WorkSaveDTO;
import com.mindlog.data.dtos.work.WorkSummaryDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkPart;
import com.mindlog.data.models.WorkTitle;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.collection.MediaCollectionService;
import com.mindlog.services.mediatype.MediaTypeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.Set;
import java.util.List;

/**
 * O catálogo global de obras. Os nomes são sempre públicos; o que é privado é a entrada que
 * aponta para a obra. Criar é de qualquer usuário, editar é do admin (ou do enriquecimento por IA).
 */
@Slf4j
@Transactional(readOnly = true)
@Service
@RequiredArgsConstructor
public class WorkService {

    /** Abaixo disto a busca por nome devolve meio catálogo: a tela pede pelo menos duas letras. */
    private static final int MIN_SEARCH_LENGTH = 2;

    private final WorkRepository repository;
    private final MediaTypeService mediaTypeService;
    private final MediaCollectionService collectionService;
    private final AuthService authService;

    /**
     * Busca no catálogo por nome, em qualquer idioma de uma vez. Termo curto demais devolve página
     * vazia em vez de varrer o catálogo inteiro.
     */
    public Page<WorkDTO> search(String term, Long mediaTypeId, Pageable pageable) {
        String q = term == null ? "" : term.trim();
        if (q.length() < MIN_SEARCH_LENGTH) return Page.empty(pageable);
        return repository.search(q, mediaTypeId, pageable).map(this::toDTO);
    }

    public WorkDTO getById(Long id) {
        return repository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("Work not found."));
    }

    /** A obra com o histórico: as temporadas ou volumes e as coleções em que ela está. */
    public WorkDetailDTO getDetail(Long id) {
        Work work = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Work not found."));
        return new WorkDetailDTO(toDTO(work), parts(work), collectionService.forWork(work));
    }

    /**
     * Cria uma obra no catálogo. Qualquer usuário cria; quem edita depois é o admin. O nome já
     * usado dentro do tipo de mídia é recusado, para a busca não devolver dois da mesma obra.
     */
    @Transactional
    public WorkDTO create(WorkSaveDTO dto) {
        User user = authService.authenticated();
        MediaType mediaType = mediaTypeService.findUsable(dto.mediaTypeId(), user.getId());
        String name = dto.canonicalTitle().trim();

        if (repository.findByMediaTypeAndCanonicalTitle(mediaType.getId(), name).isPresent())
            throw new IllegalArgumentException("A work with this name already exists in this media type.");

        Work work = create(mediaType, name, dto.nextReleaseDate(), user);
        work.setOriginalLanguage(blankToNull(dto.originalLanguage()));
        work.setReleaseYear(dto.releaseYear());
        replaceTitles(work, dto.titles());
        return toDTO(repository.save(work));
    }

    /**
     * Grava os dados da obra. Quem chama já checou quem pode (o admin, pelo
     * {@code AdminCatalogService}): aqui vale a regra do catálogo, não a de quem está na sessão.
     * O tipo de mídia também muda, porque ele é o que mais nasce errado na importação, mas só para
     * um do sistema: a obra que já está num tipo personalizado continua editável sem sair dele. O
     * nome novo não pode ser o de outra obra do mesmo tipo.
     */
    @Transactional
    public Work update(Work work, WorkSaveDTO dto) {
        MediaType mediaType = dto.mediaTypeId().equals(work.getMediaType().getId())
                ? work.getMediaType()
                : mediaTypeService.findSystem(dto.mediaTypeId());
        String name = dto.canonicalTitle().trim();

        repository.findByMediaTypeAndCanonicalTitle(mediaType.getId(), name)
                .filter(other -> !other.getId().equals(work.getId()))
                .ifPresent(other -> {
                    throw new FieldValidationException("canonicalTitle", "work_name_in_use",
                            "Another work in this media type already has this name.");
                });

        work.setMediaType(mediaType);
        work.setCanonicalTitle(name);
        work.setOriginalLanguage(blankToNull(dto.originalLanguage()));
        work.setReleaseYear(dto.releaseYear());
        work.setNextReleaseDate(dto.nextReleaseDate());
        replaceTitles(work, dto.titles());
        return repository.save(work);
    }

    /**
     * A obra com este nome dentro deste tipo de mídia, criando-a se ainda não existir. É o caminho
     * de quem digita um título que o catálogo não tem, e o da importação.
     *
     * <p>{@code nextReleaseDate} só preenche lacuna: numa obra que já tem a data, o dado é global
     * e um usuário não sobrescreve o que o admin ou a IA preencheram.
     */
    @Transactional
    public Work findOrCreate(MediaType mediaType, String title, LocalDate nextReleaseDate, User createdBy) {
        String name = title.trim();
        return repository.findByMediaTypeAndCanonicalTitle(mediaType.getId(), name)
                .map(w -> fillMissingNextRelease(w, nextReleaseDate))
                .orElseGet(() -> create(mediaType, name, nextReleaseDate, createdBy));
    }

    /** Preenche uma lacuna do dado global, nunca troca o que já está lá. */
    @Transactional
    public Work fillMissingNextRelease(Work work, LocalDate nextReleaseDate) {
        if (nextReleaseDate != null && work.getNextReleaseDate() == null) {
            work.setNextReleaseDate(nextReleaseDate);
            repository.save(work);
        }
        return work;
    }

    public WorkSummaryDTO toSummaryDTO(Work w) {
        return new WorkSummaryDTO(
                w.getId(),
                w.getCanonicalTitle(),
                w.getReleaseYear(),
                w.getNextReleaseDate(),
                titles(w)
        );
    }

    public WorkDTO toDTO(Work w) {
        MediaType type = w.getMediaType();
        return new WorkDTO(
                w.getId(),
                w.getCanonicalTitle(),
                new MediaTypeDTO(type.getId(), type.getName(), type.getIsSystem(),
                        type.getUser() != null ? type.getUser().getId() : null, type.getCreatedAt()),
                w.getOriginalLanguage(),
                w.getReleaseYear(),
                w.getNextReleaseDate(),
                titles(w)
        );
    }

    private Work create(MediaType mediaType, String name, LocalDate nextReleaseDate, User createdBy) {
        Work work = new Work();
        work.setMediaType(mediaType);
        work.setCanonicalTitle(name);
        work.setNextReleaseDate(nextReleaseDate);
        work.setCreatedBy(createdBy);
        work = repository.save(work);
        log.info("Work created: {} ({}) in media type {}", work.getId(), name, mediaType.getId());
        return work;
    }

    /**
     * Troca a lista de nomes da obra pela que veio. Um idioma tem um nome por obra: nome repetido
     * é recusado em vez de o último calado sobrescrever o primeiro.
     */
    private void replaceTitles(Work work, List<WorkTitleDTO> titles) {
        work.getTitles().clear();
        // Os antigos saem antes dos novos: o Hibernate insere antes de apagar e o índice (obra, idioma) recusaria.
        repository.flush();
        if (titles == null) return;
        Set<TitleLanguage> seen = EnumSet.noneOf(TitleLanguage.class);
        for (WorkTitleDTO t : titles) {
            if (!seen.add(t.language()))
                throw new IllegalArgumentException("A work has one name per language.");
            WorkTitle title = new WorkTitle();
            title.setWork(work);
            title.setLanguage(t.language());
            title.setTitle(t.title().trim());
            work.getTitles().add(title);
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private List<WorkPartDTO> parts(Work w) {
        return w.getParts().stream()
                .sorted(Comparator.comparing(WorkPart::getPosition))
                .map(p -> new WorkPartDTO(p.getId(), p.getKind(), p.getPosition(), p.getName(),
                        p.getStartDate(), p.getEndDate()))
                .toList();
    }

    private List<WorkTitleDTO> titles(Work w) {
        return w.getTitles().stream()
                .sorted(Comparator.comparing(t -> t.getLanguage().name()))
                .map(t -> new WorkTitleDTO(t.getLanguage(), t.getTitle()))
                .toList();
    }
}
