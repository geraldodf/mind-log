package com.mindlog.services.status;

import com.mindlog.data.dtos.status.StatusCreateDTO;
import com.mindlog.data.dtos.status.StatusDTO;
import com.mindlog.data.models.Status;
import com.mindlog.data.models.User;
import com.mindlog.repositories.StatusRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.FieldValidationException;
import com.mindlog.services.exceptions.ForbiddenException;
import com.mindlog.services.exceptions.ResourceNotFoundException;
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
public class StatusService {

    private final StatusRepository repository;
    private final UserMediaRepository userMediaRepository;
    private final AuthService authService;

    public List<StatusDTO> getAllAvailable() {
        Long userId = authService.authenticatedId();
        return repository.findAllAvailableForUser(userId).stream()
                .map(this::toDTO)
                .toList();
    }

    public List<StatusDTO> getMyCustomStatuses() {
        Long userId = authService.authenticatedId();
        return repository.findAllByUserId(userId).stream()
                .map(this::toDTO)
                .toList();
    }

    @Transactional
    public StatusDTO create(StatusCreateDTO dto) {
        User user = authService.authenticated();
        String name = dto.name().trim();
        if (repository.existsOwnByName(user.getId(), name))
            throw new FieldValidationException("name", "status_name_in_use", "You already have a status with this name.");

        Status status = new Status();
        status.setName(name);
        status.setIsSystem(false);
        status.setUser(user);
        status.setCreatedAt(Instant.now());
        status = repository.save(status);
        log.info("Status created: {} by user {}", status.getId(), user.getUsername());
        return toDTO(status);
    }

    /** Exclui um status próprio. Com entradas do dono nele, recusa, como no tipo de mídia próprio. */
    @Transactional
    public void delete(Long id) {
        User user = authService.authenticated();
        Status status = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Status not found."));

        if (status.getIsSystem()) {
            throw new ForbiddenException("System statuses cannot be deleted.");
        }

        if (!status.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("You can only delete your own statuses.");
        }

        long entries = userMediaRepository.countByUserIdAndStatusId(user.getId(), id);
        if (entries > 0)
            throw new FieldValidationException("status", "status_in_use", "This status still has "
                    + entries + " of your entries. Move them to another status or delete them first.");

        repository.delete(status);
        log.info("Status deleted: {} by user {}", id, user.getUsername());
    }

    public StatusDTO toDTO(Status s) {
        return new StatusDTO(
                s.getId(),
                s.getName(),
                s.getIsSystem(),
                s.getUser() != null ? s.getUser().getId() : null,
                s.getCreatedAt()
        );
    }
}
