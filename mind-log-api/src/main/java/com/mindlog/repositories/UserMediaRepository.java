package com.mindlog.repositories;

import com.mindlog.data.dtos.admin.UserActivityDTO;
import com.mindlog.data.dtos.imports.ExistingMediaDTO;
import com.mindlog.data.dtos.recommendation.LibraryEntryDTO;
import com.mindlog.data.enums.Recommendation;
import com.mindlog.data.enums.Visibility;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.UserMedia;
import com.mindlog.data.models.Work;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface UserMediaRepository extends JpaRepository<UserMedia, Long> {

    /**
     * Unified filtered library query. All filter parameters are optional:
     * passing {@code null} skips that filter. Replaces the previous four
     * near-identical queries (one per Recommendation value). The title filter looks at the work
     * name in every language at once, not just the canonical one.
     */
    @EntityGraph(attributePaths = {"work", "mediaType", "status"})
    @Query("""
        SELECT m FROM UserMedia m
        WHERE m.user.id = :userId
          AND (:mediaTypeId    IS NULL OR m.mediaType.id  = :mediaTypeId)
          AND (:statusId       IS NULL OR m.status.id     = :statusId)
          AND (:recommendation IS NULL OR m.recommendation = :recommendation)
          AND (:title IS NULL
            OR LOWER(m.work.canonicalTitle) LIKE LOWER(CONCAT('%', CAST(:title AS string), '%'))
            OR EXISTS (SELECT 1 FROM WorkTitle wt
                       WHERE wt.work = m.work
                         AND LOWER(wt.title) LIKE LOWER(CONCAT('%', CAST(:title AS string), '%'))))
        ORDER BY m.updatedAt DESC
        """)
    Page<UserMedia> findAllByUserIdFiltered(
            @Param("userId")         Long userId,
            @Param("mediaTypeId")    Long mediaTypeId,
            @Param("statusId")       Long statusId,
            @Param("recommendation") Recommendation recommendation,
            @Param("title")          String title,
            Pageable pageable
    );

    @Query("""
        SELECT m FROM UserMedia m
        WHERE m.user.id = :userId
          AND m.work.nextReleaseDate IS NOT NULL
          AND m.work.nextReleaseDate >= :today
        ORDER BY m.work.nextReleaseDate ASC
        """)
    List<UserMedia> findUpcomingReleases(@Param("userId") Long userId, @Param("today") LocalDate today);

    @Query("SELECT m FROM UserMedia m WHERE m.work.nextReleaseDate = :date")
    List<UserMedia> findByNextReleaseDate(@Param("date") LocalDate date);

    @Query("SELECT COUNT(m) FROM UserMedia m WHERE FUNCTION('DATE', m.createdAt) = CURRENT_DATE")
    long countMediaCreatedToday();

    @Query("SELECT COUNT(DISTINCT m.user.id) FROM UserMedia m WHERE FUNCTION('DATE', m.createdAt) = CURRENT_DATE")
    long countDistinctActiveUsersToday();

    @Query("SELECT COUNT(m) FROM UserMedia m WHERE m.user.id = :userId AND m.visibility = :visibility")
    long countByUserIdAndVisibility(@Param("userId") Long userId, @Param("visibility") Visibility visibility);

    @Query("""
        SELECT m FROM UserMedia m
        WHERE m.user.id = :userId
          AND m.visibility = com.mindlog.data.enums.Visibility.PUBLIC
          AND (:mediaTypeId IS NULL OR m.mediaType.id = :mediaTypeId)
          AND (:statusId    IS NULL OR m.status.id    = :statusId)
        ORDER BY m.updatedAt DESC
        """)
    Page<UserMedia> findPublicByUserIdFiltered(
            @Param("userId")      Long userId,
            @Param("mediaTypeId") Long mediaTypeId,
            @Param("statusId")    Long statusId,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"work", "mediaType", "status"})
    @Query("""
        SELECT m FROM UserMedia m
        WHERE m.user.id = :userId AND m.isFavorite = true
        ORDER BY m.topRank ASC NULLS LAST, m.rating DESC NULLS LAST
        """)
    List<UserMedia> findFavoritesByUserId(@Param("userId") Long userId);

    @EntityGraph(attributePaths = {"work", "mediaType", "status"})
    @Query("""
        SELECT m FROM UserMedia m
        WHERE m.user.id = :userId
          AND m.status.isSystem = true
          AND m.status.name = 'Planned'
        ORDER BY m.mediaType.name ASC, m.plannedOrder ASC NULLS LAST, m.createdAt ASC
        """)
    List<UserMedia> findPlannedByUserId(@Param("userId") Long userId);

    /** Tipos de mídia em que o usuário realmente tem entradas, independente de paginação. */
    @Query("""
        SELECT DISTINCT m.mediaType FROM UserMedia m
        WHERE m.user.id = :userId
        ORDER BY m.mediaType.name ASC
        """)
    List<MediaType> findUsedMediaTypesByUserId(@Param("userId") Long userId);

    /**
     * Completed entries placed in a year by their end date, or by their start date when the end
     * date is missing. Entries with neither date are in no year (see {@link #countCompletedWithoutDates}).
     */
    @Query("""
        SELECT m FROM UserMedia m JOIN FETCH m.mediaType JOIN FETCH m.work
        WHERE m.user.id = :userId
          AND m.status.isSystem = true
          AND m.status.name = 'Completed'
          AND COALESCE(m.endDate, m.startDate) BETWEEN :from AND :to
        ORDER BY COALESCE(m.endDate, m.startDate) ASC, m.id ASC
        """)
    List<UserMedia> findCompletedBetween(
            @Param("userId") Long userId,
            @Param("from")   LocalDate from,
            @Param("to")     LocalDate to
    );

    @Query("""
        SELECT COUNT(m) FROM UserMedia m
        WHERE m.user.id = :userId
          AND m.status.isSystem = true
          AND m.status.name = 'Completed'
          AND m.endDate IS NULL AND m.startDate IS NULL
        """)
    long countCompletedWithoutDates(@Param("userId") Long userId);

    @Query("""
        SELECT DISTINCT EXTRACT(YEAR FROM COALESCE(m.endDate, m.startDate)) FROM UserMedia m
        WHERE m.user.id = :userId
          AND m.status.isSystem = true
          AND m.status.name = 'Completed'
          AND COALESCE(m.endDate, m.startDate) IS NOT NULL
        ORDER BY EXTRACT(YEAR FROM COALESCE(m.endDate, m.startDate)) DESC
        """)
    List<Integer> findCompletedYears(@Param("userId") Long userId);

    /** Título e tipo de tudo que o usuário tem, para a importação reconhecer duplicados. */
    @Query("""
        SELECT new com.mindlog.data.dtos.imports.ExistingMediaDTO(m.work.canonicalTitle, m.mediaType.name)
        FROM UserMedia m
        WHERE m.user.id = :userId
        """)
    List<ExistingMediaDTO> findTitlesByUserId(@Param("userId") Long userId);

    /** Entradas bem avaliadas (nota mínima): a base do gosto para as recomendações. */
    @Query("""
        SELECT new com.mindlog.data.dtos.recommendation.LibraryEntryDTO(
            m.work.canonicalTitle, m.mediaType.name, m.rating, m.recommendation)
        FROM UserMedia m
        WHERE m.user.id = :userId AND m.rating >= :minRating
        ORDER BY m.updatedAt DESC
        """)
    List<LibraryEntryDTO> findLikedEntries(@Param("userId") Long userId, @Param("minRating") int minRating,
                                           Pageable pageable);

    @Query("SELECT COUNT(m) FROM UserMedia m WHERE m.user.id = :userId AND m.rating >= :minRating")
    long countLikedEntries(@Param("userId") Long userId, @Param("minRating") int minRating);

    /** Entradas mal avaliadas ou marcadas como não recomendadas: o que não repetir. */
    @Query("""
        SELECT new com.mindlog.data.dtos.recommendation.LibraryEntryDTO(
            m.work.canonicalTitle, m.mediaType.name, m.rating, m.recommendation)
        FROM UserMedia m
        WHERE m.user.id = :userId
          AND (m.rating <= :maxRating OR m.recommendation = com.mindlog.data.enums.Recommendation.NOT_RECOMMEND)
        ORDER BY m.updatedAt DESC
        """)
    List<LibraryEntryDTO> findAvoidEntries(@Param("userId") Long userId, @Param("maxRating") int maxRating,
                                           Pageable pageable);

    @Query("SELECT m.work.canonicalTitle FROM UserMedia m WHERE m.user.id = :userId ORDER BY m.updatedAt DESC")
    List<String> findRecentTitles(@Param("userId") Long userId, Pageable pageable);

    /** Já tem este título na biblioteca? Casa pelo nome canônico da obra, em qualquer tipo de mídia. */
    @Query("""
        SELECT COUNT(m) > 0 FROM UserMedia m
        WHERE m.user.id = :userId AND LOWER(m.work.canonicalTitle) = LOWER(:title)
        """)
    boolean existsByUserIdAndTitleIgnoreCase(@Param("userId") Long userId, @Param("title") String title);

    @Modifying
    @Query("DELETE FROM UserMedia m WHERE m.user.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);

    /** Fusão de duplicatas: as entradas da obra que some passam a apontar para a que fica. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE UserMedia m SET m.work = :target WHERE m.work = :source")
    int repointWork(@Param("source") Work source, @Param("target") Work target);

    /**
     * Os tipos gravados nas entradas da obra, fora o informado: primeiro os do sistema, depois os de
     * mais entradas e, no empate, o de menor id.
     */
    @Query("""
        SELECT t FROM UserMedia m JOIN m.mediaType t
        WHERE m.work.id = :workId AND t.id <> :mediaTypeId
        GROUP BY t
        ORDER BY t.isSystem DESC, COUNT(m) DESC, t.id ASC
        """)
    List<MediaType> findOtherMediaTypesByWorkId(@Param("workId") Long workId, @Param("mediaTypeId") Long mediaTypeId);

    long countByWorkId(Long workId);

    /** O gatilho do enriquecimento é da biblioteca: a pessoa precisa acompanhar a obra. */
    long countByUserIdAndWorkId(Long userId, Long workId);

    long countByUserIdAndMediaTypeId(Long userId, Long mediaTypeId);

    long countByUserIdAndStatusId(Long userId, Long statusId);

    @Query("""
        SELECT new com.mindlog.data.dtos.admin.UserActivityDTO(
            m.user.id, m.user.username, m.user.picture, COUNT(m))
        FROM UserMedia m
        GROUP BY m.user.id, m.user.username, m.user.picture
        ORDER BY COUNT(m) DESC
        """)
    Page<UserActivityDTO> findMostActiveUsers(Pageable pageable);
}
