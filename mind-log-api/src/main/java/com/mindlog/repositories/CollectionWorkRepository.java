package com.mindlog.repositories;

import com.mindlog.data.models.CollectionWork;
import com.mindlog.data.models.Work;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CollectionWorkRepository extends JpaRepository<CollectionWork, Long> {

    /**
     * Fusão: onde as duas obras já estão na mesma coleção, a ligação da que some é apagada, senão
     * a coleção ficaria com a mesma obra duas vezes (e a unicidade do banco recusaria).
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        DELETE FROM CollectionWork cw
        WHERE cw.work = :source
          AND cw.collection.id IN (SELECT other.collection.id FROM CollectionWork other WHERE other.work = :target)
        """)
    int deleteLinksAlreadyOnTarget(@Param("source") Work source, @Param("target") Work target);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE CollectionWork cw SET cw.work = :target WHERE cw.work = :source")
    int repointToWork(@Param("source") Work source, @Param("target") Work target);
}
