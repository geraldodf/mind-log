package com.mindlog.services.mediatype;

import com.mindlog.data.dtos.mediatype.MediaTypeCreateDTO;
import com.mindlog.data.dtos.mediatype.MediaTypeDTO;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.User;
import com.mindlog.repositories.MediaTypeRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ForbiddenException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.work.RemoveCustomTypeWorks;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Slf4j
@Transactional(readOnly = true)
@Service
@RequiredArgsConstructor
public class MediaTypeService {

    private final MediaTypeRepository repository;
    private final UserMediaRepository userMediaRepository;
    private final AuthService authService;
    private final RemoveCustomTypeWorks removeCustomTypeWorks;

    public List<MediaTypeDTO> getAllAvailable() {
        Long userId = authService.authenticatedId();
        return repository.findAllAvailableForUser(userId).stream()
                .map(this::toDTO)
                .toList();
    }

    public List<MediaTypeDTO> getMyCustomTypes() {
        Long userId = authService.authenticatedId();
        return repository.findAllByUserId(userId).stream()
                .map(this::toDTO)
                .toList();
    }

    /**
     * Tipo de mídia que o usuário pode usar: do sistema ou dele mesmo. O tipo personalizado de
     * outra pessoa responde como inexistente, para não confirmar que o id existe nem devolver o
     * nome dele.
     */
    public MediaType findUsable(Long id, Long userId) {
        return repository.findById(id)
                .filter(t -> Boolean.TRUE.equals(t.getIsSystem())
                        || (t.getUser() != null && t.getUser().getId().equals(userId)))
                .orElseThrow(() -> new ResourceNotFoundException("Media type not found."));
    }

    /**
     * Tipo de mídia do sistema, o único destino de uma obra que o admin muda de tipo: num tipo
     * personalizado, a obra que está em outras bibliotecas dependeria da conta de uma pessoa só.
     */
    public MediaType findSystem(Long id) {
        MediaType mediaType = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Media type not found."));
        if (!mediaType.getIsSystem())
            throw new FieldValidationException("mediaTypeId", "media_type_not_system",
                    "A work can only be moved to a system media type.");
        return mediaType;
    }

    @Transactional
    public MediaTypeDTO create(MediaTypeCreateDTO dto) {
        User user = authService.authenticated();
        String name = dto.name().trim();
        if (repository.existsOwnByName(user.getId(), name))
            throw new FieldValidationException("name", "media_type_name_in_use",
                    "You already have a media type with this name.");

        MediaType mediaType = new MediaType();
        mediaType.setName(name);
        mediaType.setIsSystem(false);
        mediaType.setUser(user);
        mediaType.setCreatedAt(Instant.now());
        mediaType = repository.save(mediaType);
        log.info("MediaType created: {} by user {}", mediaType.getId(), user.getUsername());
        return toDTO(mediaType);
    }

    /**
     * Exclui um tipo personalizado. Com entradas do dono nele, recusa: levá-las junto apagaria nota e
     * review sem aviso. As obras que ficaram no tipo são tratadas por {@link RemoveCustomTypeWorks}.
     */
    @Transactional
    public void delete(Long id) {
        User user = authService.authenticated();
        MediaType mediaType = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Media type not found."));

        if (mediaType.getIsSystem()) {
            throw new ForbiddenException("System media types cannot be deleted.");
        }

        if (!mediaType.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("You can only delete your own media types.");
        }

        long entries = userMediaRepository.countByUserIdAndMediaTypeId(user.getId(), id);
        if (entries > 0)
            throw new FieldValidationException("mediaType", "media_type_in_use", "This media type still has "
                    + entries + " of your entries. Move them to another type or delete them first.");

        removeCustomTypeWorks.perform(id);
        repository.delete(mediaType);
        log.info("MediaType deleted: {} by user {}", id, user.getUsername());
    }

    private MediaTypeDTO toDTO(MediaType m) {
        return new MediaTypeDTO(
                m.getId(),
                m.getName(),
                m.getIsSystem(),
                m.getUser() != null ? m.getUser().getId() : null,
                m.getCreatedAt()
        );
    }
}
