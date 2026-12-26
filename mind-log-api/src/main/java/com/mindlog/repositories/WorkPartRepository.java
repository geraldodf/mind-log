package com.mindlog.repositories;

import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkPart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkPartRepository extends JpaRepository<WorkPart, Long> {

    List<WorkPart> findByWorkIdOrderByPositionAsc(Long workId);

    long countByWorkId(Long workId);

    /**
     * Fusão: as partes da obra que some passam para a que fica. Em consulta, não pela lista da
     * entidade: a lista tem remoção de órfão, e limpá-la apagaria as partes em vez de movê-las.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE WorkPart p SET p.work = :target WHERE p.work = :source")
    int repointToWork(@Param("source") Work source, @Param("target") Work target);
}
