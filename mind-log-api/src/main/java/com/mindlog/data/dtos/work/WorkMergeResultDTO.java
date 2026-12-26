package com.mindlog.data.dtos.work;

/**
 * O que a fusão moveu. {@code usersWithBothWorks} é o aviso que importa: esses usuários ficaram
 * com duas entradas da mesma obra, porque apagar uma apagaria nota, review e datas de alguém.
 */
public record WorkMergeResultDTO(
        Long keptWorkId,
        long movedEntries,
        long movedCollectionLinks,
        long movedParts,
        long usersWithBothWorks
) {}
