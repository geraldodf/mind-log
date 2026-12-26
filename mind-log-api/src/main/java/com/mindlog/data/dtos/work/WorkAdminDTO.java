package com.mindlog.data.dtos.work;

import java.time.LocalDate;

/**
 * Uma obra na lista do admin, com o que ele precisa para achar duplicata: quantas entradas de
 * biblioteca apontam para ela, quantas partes e em quantas coleções está. Sem a lista de nomes:
 * a lista é para varrer, e os nomes aparecem ao abrir a obra.
 */
public record WorkAdminDTO(
        Long id,
        String canonicalTitle,
        String mediaTypeName,
        Integer releaseYear,
        LocalDate nextReleaseDate,
        long entryCount,
        long partCount,
        long collectionCount
) {}
