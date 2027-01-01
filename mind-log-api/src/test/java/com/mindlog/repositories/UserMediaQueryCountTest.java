package com.mindlog.repositories;

import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Status;
import com.mindlog.data.models.User;
import com.mindlog.data.models.UserMedia;
import com.mindlog.data.models.Work;
import com.mindlog.services.usermedia.UserMediaService;
import com.mindlog.support.JpaTestConfig;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;

/** Biblioteca, Favoritos e Planejados: a lista e os nomes traduzidos, nunca uma consulta por obra. */
@Transactional
@SpringJUnitConfig(JpaTestConfig.class)
class UserMediaQueryCountTest {

    @Autowired private UserMediaRepository repository;
    @Autowired private EntityManager entityManager;
    @Autowired private EntityManagerFactory factory;

    private final UserMediaService mapper = new UserMediaService(null, null, null, null, null, null);
    private Long userId;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setUsername("query-counter");
        entityManager.persist(user);
        userId = user.getId();

        MediaType type = new MediaType();
        type.setName("Counted");
        type.setIsSystem(true);
        entityManager.persist(type);

        Status planned = new Status();
        planned.setName("Planned");
        planned.setIsSystem(true);
        entityManager.persist(planned);

        for (int i = 0; i < 5; i++) {
            Work work = new Work();
            work.setMediaType(type);
            work.setCanonicalTitle("Counted work " + i);
            entityManager.persist(work);
            UserMedia media = new UserMedia();
            media.setUser(user);
            media.setWork(work);
            media.setMediaType(type);
            media.setStatus(planned);
            media.setIsFavorite(true);
            entityManager.persist(media);
        }
        entityManager.flush();
    }

    @Test
    void library_shouldNotQueryOncePerWork() {
        assertThat(queries(() -> repository
                .findAllByUserIdFiltered(userId, null, null, null, null, PageRequest.of(0, 12)).getContent()))
                .isEqualTo(2);
    }

    @Test
    void favorites_shouldNotQueryOncePerWork() {
        assertThat(queries(() -> repository.findFavoritesByUserId(userId))).isEqualTo(2);
    }

    @Test
    void planned_shouldNotQueryOncePerWork() {
        assertThat(queries(() -> repository.findPlannedByUserId(userId))).isEqualTo(2);
    }

    private long queries(Supplier<List<UserMedia>> list) {
        entityManager.clear();
        Statistics statistics = factory.unwrap(SessionFactory.class).getStatistics();
        statistics.clear();
        assertThat(list.get().stream().map(mapper::toDTO)).hasSize(5);
        return statistics.getPrepareStatementCount();
    }
}
