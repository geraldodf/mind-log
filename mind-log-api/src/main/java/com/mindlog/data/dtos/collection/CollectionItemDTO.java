package com.mindlog.data.dtos.collection;

import com.mindlog.data.dtos.work.WorkTitleDTO;

import java.util.List;

/** Uma obra como ela aparece na lista de uma coleção: o bastante para a tela de detalhe mostrar. */
public record CollectionItemDTO(
        Long workId,
        String canonicalTitle,
        List<WorkTitleDTO> titles,
        String mediaTypeName,
        Integer releaseYear,
        Integer position
) {}
