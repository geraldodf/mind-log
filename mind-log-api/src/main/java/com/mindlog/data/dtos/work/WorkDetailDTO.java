package com.mindlog.data.dtos.work;

import com.mindlog.data.dtos.collection.CollectionDTO;

import java.util.List;

/**
 * A obra com o histórico dela: as temporadas ou volumes que já passaram e as coleções a que
 * pertence, cada uma com as obras na ordem. É o que a tela de detalhe precisa; a busca devolve
 * só o {@link WorkDTO}, para não carregar a franquia inteira a cada resultado.
 */
public record WorkDetailDTO(
        WorkDTO work,
        List<WorkPartDTO> parts,
        List<CollectionDTO> collections
) {}
