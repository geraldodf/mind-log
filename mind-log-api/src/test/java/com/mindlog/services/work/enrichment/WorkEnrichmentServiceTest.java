package com.mindlog.services.work.enrichment;

import com.mindlog.data.dtos.enrichment.EnrichmentResultDTO;
import com.mindlog.data.dtos.work.WorkDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.models.MediaType;
import com.mindlog.data.models.Role;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkEnrichment;
import com.mindlog.data.models.WorkPart;
import com.mindlog.infra.ai.LlmProvider;
import com.mindlog.infra.ai.LlmRequest;
import com.mindlog.infra.ai.LlmResponse;
import com.mindlog.repositories.CollectionWorkRepository;
import com.mindlog.repositories.MediaCollectionRepository;
import com.mindlog.repositories.UserMediaRepository;
import com.mindlog.repositories.WorkEnrichmentRepository;
import com.mindlog.repositories.WorkPartRepository;
import com.mindlog.repositories.WorkRepository;
import com.mindlog.services.AuthService;
import com.mindlog.services.exceptions.AIRateLimitException;
import com.mindlog.services.exceptions.AIUnavailableException;
import com.mindlog.services.exceptions.ForbiddenException;
import com.mindlog.services.work.WorkService;
import com.mindlog.support.Works;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class WorkEnrichmentServiceTest {

    @Mock private WorkRepository workRepository;
    @Mock private WorkPartRepository partRepository;
    @Mock private WorkEnrichmentRepository enrichmentRepository;
    @Mock private MediaCollectionRepository collectionRepository;
    @Mock private CollectionWorkRepository collectionWorkRepository;
    @Mock private UserMediaRepository userMediaRepository;
    @Mock private WorkEnrichmentPromptBuilder promptBuilder;
    @Mock private WorkEnrichmentResponseParser parser;
    @Mock private WorkService workService;
    @Mock private AuthService authService;
    @Mock private ObjectProvider<LlmProvider> llmProvider;
    @Mock private TransactionTemplate transaction;
    @Mock private LlmProvider provider;

    @InjectMocks
    private WorkEnrichmentService service;

    private User user;
    private Work work;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("tester");

        work = Works.of("Breaking Bad");
        MediaType type = new MediaType();
        type.setId(1L);
        type.setName("Series");
        work.setMediaType(type);

        when(authService.authenticated()).thenReturn(user);
        when(workRepository.findById(1L)).thenReturn(Optional.of(work));
        when(workRepository.save(any(Work.class))).thenAnswer(i -> i.getArgument(0));
        when(llmProvider.getIfAvailable()).thenReturn(provider);
        when(userMediaRepository.countByUserIdAndWorkId(1L, 1L)).thenReturn(1L);
        when(workService.toDTO(any())).thenReturn(new WorkDTO(1L, "Breaking Bad", null, null, null, null, List.of()));
        when(promptBuilder.build(any())).thenReturn(new LlmRequest("s", "u", java.util.Map.of(), 10));
        when(provider.generateJson(any())).thenReturn(new LlmResponse("{}", "model", 10, 20));
        when(enrichmentRepository.save(any(WorkEnrichment.class))).thenAnswer(i -> i.getArgument(0));
        when(transaction.execute(any())).thenAnswer(i ->
                ((TransactionCallback<Object>) i.getArgument(0)).doInTransaction(null));
    }

    @Test
    void shouldRefuseAWorkThatIsNotInTheLibrary() {
        when(userMediaRepository.countByUserIdAndWorkId(1L, 1L)).thenReturn(0L);

        assertThatThrownBy(() -> service.enrichFromLibrary(1L)).isInstanceOf(ForbiddenException.class);
        verify(provider, never()).generateJson(any());
    }

    @Test
    void shouldRefuseWhenNoProviderIsConfigured() {
        when(llmProvider.getIfAvailable()).thenReturn(null);

        assertThatThrownBy(() -> service.enrichFromLibrary(1L)).isInstanceOf(AIUnavailableException.class);
    }

    /** Obra enriquecida há pouco volta como está: nada vai ao modelo e nada gasta do limite. */
    @Test
    void shouldAnswerFromTheCacheWindowWithoutCallingTheModel() {
        when(enrichmentRepository.enrichedRecently(anyLong(), any())).thenReturn(true);

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        assertThat(result.fromCache()).isTrue();
        assertThat(result.filled()).isEmpty();
        verify(provider, never()).generateJson(any());
        verify(enrichmentRepository, never()).save(any(WorkEnrichment.class));
    }

    @Test
    void shouldRefuseWhenTheDailyLimitIsSpent() {
        when(enrichmentRepository.countByRequestedByIdAndCreatedAtAfter(anyLong(), any())).thenReturn(10L);

        assertThatThrownBy(() -> service.enrichFromLibrary(1L)).isInstanceOf(AIRateLimitException.class);
        verify(provider, never()).generateJson(any());
    }

    /** O admin cuida do catálogo inteiro: o limite dele é outro, e não precisa ter a obra. */
    @Test
    void shouldLetTheAdminGoPastTheUserLimitAndWithoutTheWorkInTheLibrary() {
        user.addRole(role("ROLE_ADMIN"));
        when(authService.isAdmin(user)).thenReturn(true);
        when(userMediaRepository.countByUserIdAndWorkId(1L, 1L)).thenReturn(0L);
        when(enrichmentRepository.countByRequestedByIdAndCreatedAtAfter(anyLong(), any())).thenReturn(50L);
        when(parser.parse(any())).thenReturn(enriched(2008, null, null, List.of(), List.of(), null));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        assertThat(result.fromCache()).isFalse();
        verify(provider).generateJson(any());
    }

    @Test
    void shouldFillOnlyTheGaps() {
        work.setReleaseYear(1999);
        work.setOriginalLanguage("en");
        when(parser.parse(any())).thenReturn(enriched(2008, "ja", null, List.of(), List.of(), null));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        assertThat(work.getReleaseYear()).isEqualTo(1999);
        assertThat(work.getOriginalLanguage()).isEqualTo("en");
        assertThat(result.filled()).isEmpty();
    }

    @Test
    void shouldFillTheEmptyFields() {
        when(parser.parse(any())).thenReturn(enriched(2008, "en", null,
                List.of(new com.mindlog.data.dtos.work.WorkTitleDTO(TitleLanguage.PT_BR, "Breaking Bad")),
                List.of(), null));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        assertThat(work.getReleaseYear()).isEqualTo(2008);
        assertThat(work.getOriginalLanguage()).isEqualTo("en");
        assertThat(work.getTitles()).hasSize(1);
        assertThat(result.filled()).containsExactly("releaseYear", "originalLanguage", "titles");
    }

    /** Uma data de próximo lançamento que já passou está velha por definição: essa troca pode. */
    @Test
    void shouldReplaceANextReleaseDateThatAlreadyPassed() {
        work.setNextReleaseDate(LocalDate.of(2020, 1, 1));
        LocalDate ahead = LocalDate.now().plusMonths(2);
        when(parser.parse(any())).thenReturn(enriched(null, null, ahead, List.of(), List.of(), null));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        assertThat(work.getNextReleaseDate()).isEqualTo(ahead);
        assertThat(result.filled()).contains("nextReleaseDate");
    }

    @Test
    void shouldKeepANextReleaseDateStillAhead() {
        LocalDate stored = LocalDate.now().plusMonths(6);
        work.setNextReleaseDate(stored);
        when(parser.parse(any())).thenReturn(enriched(null, null, LocalDate.now().plusMonths(2), List.of(), List.of(), null));

        service.enrichFromLibrary(1L);

        assertThat(work.getNextReleaseDate()).isEqualTo(stored);
    }

    @Test
    void shouldNotTouchThePartsOfAWorkThatAlreadyHasThem() {
        when(partRepository.countByWorkId(1L)).thenReturn(3L);
        when(parser.parse(any())).thenReturn(enriched(null, null, null, List.of(),
                List.of(new com.mindlog.data.dtos.enrichment.EnrichedPart(
                        com.mindlog.data.enums.WorkPartKind.SEASON, 1, null, null, null)), null));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        verify(partRepository, never()).saveAll(any());
        assertThat(result.filled()).doesNotContain("parts");
    }

    @Test
    void shouldAddThePartsOfAWorkThatHasNone() {
        when(partRepository.countByWorkId(1L)).thenReturn(0L);
        when(partRepository.saveAll(any())).thenAnswer(i -> i.getArgument(0));
        when(parser.parse(any())).thenReturn(enriched(null, null, null, List.of(),
                List.of(new com.mindlog.data.dtos.enrichment.EnrichedPart(
                        com.mindlog.data.enums.WorkPartKind.SEASON, 1, "First", null, null)), null));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        assertThat(result.filled()).contains("parts");
        verify(partRepository).saveAll(any());
    }

    /** Coleção não nasce da resposta do modelo: nome que não existe simplesmente não liga nada. */
    @Test
    void shouldNeverCreateACollectionFromTheModelAnswer() {
        when(collectionRepository.findByCanonicalName("Heisenberg Saga")).thenReturn(Optional.empty());
        when(parser.parse(any())).thenReturn(enriched(null, null, null, List.of(), List.of(), "Heisenberg Saga"));

        EnrichmentResultDTO result = service.enrichFromLibrary(1L);

        verify(collectionRepository, never()).save(any());
        verify(collectionWorkRepository, never()).save(any());
        assertThat(result.filled()).doesNotContain("collection");
    }

    @Test
    void shouldRecordTheCostEvenWhenNothingWasFilled() {
        work.setReleaseYear(1999);
        when(parser.parse(any())).thenReturn(enriched(2008, null, null, List.of(), List.of(), null));

        service.enrichFromLibrary(1L);

        verify(enrichmentRepository).save(any(WorkEnrichment.class));
    }

    @Test
    void batch_shouldStopWhenTheDailyLimitRunsOut() {
        user.addRole(role("ROLE_ADMIN"));
        when(authService.isAdmin(user)).thenReturn(true);
        when(workRepository.findById(2L)).thenReturn(Optional.of(work));
        when(enrichmentRepository.countByRequestedByIdAndCreatedAtAfter(anyLong(), any()))
                .thenReturn(99L).thenReturn(100L);
        when(parser.parse(any())).thenReturn(enriched(2008, null, null, List.of(), List.of(), null));

        List<EnrichmentResultDTO> results = service.enrichBatch(List.of(1L, 2L));

        assertThat(results).hasSize(1);
    }

    private com.mindlog.data.dtos.enrichment.EnrichedWork enriched(
            Integer year, String language, LocalDate nextRelease,
            List<com.mindlog.data.dtos.work.WorkTitleDTO> titles,
            List<com.mindlog.data.dtos.enrichment.EnrichedPart> parts, String collectionName) {
        return new com.mindlog.data.dtos.enrichment.EnrichedWork(year, language, nextRelease, titles, parts, collectionName);
    }

    private Role role(String authority) {
        Role role = new Role();
        role.setAuthority(authority);
        return role;
    }
}
