package com.mindlog.services.work;

import com.mindlog.data.dtos.mediatype.MediaTypeDTO;
import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.dtos.work.WorkSummaryDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.WorkRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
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

    private final WorkRepository repository;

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

    private List<WorkTitleDTO> titles(Work w) {
        return w.getTitles().stream()
                .sorted(Comparator.comparing(t -> t.getLanguage().name()))
                .map(t -> new WorkTitleDTO(t.getLanguage(), t.getTitle()))
                .toList();
    }
}
