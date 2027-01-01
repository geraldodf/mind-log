package com.mindlog.services.catalog;

import com.mindlog.data.dtos.collection.CollectionSaveDTO;
import com.mindlog.data.dtos.work.WorkSaveDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.MediaCollection;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Work;
import com.mindlog.repositories.MediaCollectionRepository;
import com.mindlog.repositories.MediaTypeRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.collection.MediaCollectionService;
import com.mindlog.services.mediatype.MediaTypeService;
import com.mindlog.services.work.WorkService;
import com.mindlog.support.JpaTestConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import javax.sql.DataSource;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/** Regravar nomes e obras sobre o que já existe: os índices únicos do V7 e do V8 valem a cada comando. */
@SpringJUnitConfig(JpaTestConfig.class)
class CatalogPersistenceTest {

    @Autowired private WorkRepository workRepository;
    @Autowired private MediaCollectionRepository collectionRepository;
    @Autowired private MediaTypeRepository mediaTypeRepository;
    @Autowired private PlatformTransactionManager transactionManager;
    @Autowired private DataSource dataSource;

    private TransactionTemplate transaction;
    private WorkService workService;
    private MediaCollectionService collectionService;

    @BeforeEach
    void setUp() {
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        jdbc.execute("ALTER TABLE work_titles ADD CONSTRAINT IF NOT EXISTS uq_wt UNIQUE (work_id, language)");
        jdbc.execute("ALTER TABLE collection_titles ADD CONSTRAINT IF NOT EXISTS uq_ct UNIQUE (collection_id, language)");
        jdbc.execute("ALTER TABLE collection_works ADD CONSTRAINT IF NOT EXISTS uq_cw UNIQUE (collection_id, work_id)");

        transaction = new TransactionTemplate(transactionManager);
        collectionService = new MediaCollectionService(collectionRepository, workRepository, mock(AuthService.class));
        workService = new WorkService(workRepository, mock(MediaTypeService.class), collectionService,
                mock(AuthService.class));
    }

    @Test
    void update_shouldSaveAWorkThatAlreadyHasATranslation() {
        Long id = work("Spirited Away");
        WorkSaveDTO dto = new WorkSaveDTO(typeOf(id), "Spirited Away", null, null, null, List.of(
                new WorkTitleDTO(TitleLanguage.PT_BR, "A Viagem de Chihiro")));
        transaction.executeWithoutResult(s -> workService.update(workRepository.findById(id).orElseThrow(), dto));

        transaction.executeWithoutResult(s -> workService.update(workRepository.findById(id).orElseThrow(), dto));

        transaction.executeWithoutResult(s -> assertThat(workRepository.findById(id).orElseThrow().getTitles())
                .extracting(t -> t.getTitle()).containsExactly("A Viagem de Chihiro"));
    }

    @Test
    void update_shouldSaveACollectionThatAlreadyHasNamesAndWorks() {
        Long first = work("Alien");
        Long second = work("Aliens");
        MediaCollection created = new MediaCollection();
        created.setCanonicalName("Alien Saga");
        Long id = transaction.execute(s -> collectionRepository.save(created).getId());
        List<WorkTitleDTO> titles = List.of(new WorkTitleDTO(TitleLanguage.PT_BR, "Saga Alien"));
        update(id, new CollectionSaveDTO("Alien Saga", titles, List.of(first, second)));

        update(id, new CollectionSaveDTO("Alien Saga", titles, List.of(second, first)));

        transaction.executeWithoutResult(s -> {
            MediaCollection saved = collectionRepository.findById(id).orElseThrow();
            assertThat(saved.getTitles()).extracting(t -> t.getTitle()).containsExactly("Saga Alien");
            assertThat(saved.getWorks()).extracting(w -> w.getWork().getId()).containsExactly(second, first);
        });
    }

    private void update(Long id, CollectionSaveDTO dto) {
        transaction.executeWithoutResult(s ->
                collectionService.update(collectionRepository.findById(id).orElseThrow(), dto));
    }

    private Long work(String name) {
        return transaction.execute(s -> {
            MediaType type = new MediaType();
            type.setName("Type of " + name);
            type.setIsSystem(true);
            mediaTypeRepository.save(type);
            Work work = new Work();
            work.setMediaType(type);
            work.setCanonicalTitle(name);
            return workRepository.save(work).getId();
        });
    }

    private Long typeOf(Long workId) {
        return transaction.execute(s -> workRepository.findById(workId).orElseThrow().getMediaType().getId());
    }
}
