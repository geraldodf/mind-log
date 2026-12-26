package com.mindlog.data.dtos.collection;

import com.mindlog.data.dtos.work.WorkTitleDTO;

import java.util.List;

/** Saga, trilogia ou franquia, com as obras na ordem dela. */
public record CollectionDTO(
        Long id,
        String canonicalName,
        List<WorkTitleDTO> titles,
        List<CollectionItemDTO> works
) {}
