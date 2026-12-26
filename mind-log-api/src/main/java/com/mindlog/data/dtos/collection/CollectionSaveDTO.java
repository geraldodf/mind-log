package com.mindlog.data.dtos.collection;

import com.mindlog.data.dtos.work.WorkTitleDTO;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Criação e edição de uma coleção. Criar é de qualquer usuário; editar, só do admin.
 * {@code workIds} é a ordem: a posição de cada obra é a posição dela nesta lista, 1..n.
 */
public record CollectionSaveDTO(
        @NotBlank(message = "Name is required")
        @Size(max = 255, message = "Name must not exceed 255 characters")
        String canonicalName,

        List<@Valid WorkTitleDTO> titles,

        @Size(max = 200, message = "A collection holds at most 200 works")
        List<@NotNull Long> workIds
) {}
