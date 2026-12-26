package com.mindlog.services.work.enrichment;

import com.mindlog.data.dtos.enrichment.EnrichedPart;
import com.mindlog.data.dtos.enrichment.EnrichedWork;
import com.mindlog.data.dtos.enrichment.EnrichmentQuotaDTO;
import com.mindlog.data.dtos.enrichment.EnrichmentResultDTO;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.RolesENUM;
import com.mindlog.data.models.CollectionWork;
import com.mindlog.data.models.MediaCollection;
import com.mindlog.data.models.User;
import com.mindlog.data.models.Work;
import com.mindlog.data.models.WorkEnrichment;
import com.mindlog.data.models.WorkPart;
import com.mindlog.data.models.WorkTitle;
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
import com.mindlog.services.exceptions.ResourceNotFoundException;
import com.mindlog.services.work.WorkService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Preenche os dados de uma obra do catálogo com a ajuda do modelo. Uma chamada por obra.
 *
 * <p>Três guardas sobre o custo e sobre o dado de todo mundo:
 *
 * <ul>
 *   <li><b>Só preenche lacuna.</b> Nada que já tem valor é trocado, porque o dado é global e o que
 *       o admin corrigiu à mão vale mais que o palpite do modelo. A única exceção é a data do
 *       próximo lançamento já vencida, que por definição está velha.
 *   <li><b>Janela de cache.</b> Obra enriquecida nos últimos {@value #CACHE_DAYS} dias volta como
 *       está, sem ir ao modelo e sem gastar limite: dado de catálogo quase não muda.
 *   <li><b>Limite por pessoa.</b> {@value #USER_DAILY_LIMIT} obras por 24 h para quem usa o app e
 *       {@value #ADMIN_DAILY_LIMIT} para o admin, que é quem cuida do catálogo inteiro.
 * </ul>
 *
 * <p>A coleção que o modelo devolve só <b>liga a obra a uma coleção que já existe</b>; o serviço
 * nunca cria coleção a partir da resposta, e nunca liga outras obras por semelhança de nome.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WorkEnrichmentService {

    static final int USER_DAILY_LIMIT = 10;
    static final int ADMIN_DAILY_LIMIT = 100;
    static final int CACHE_DAYS = 7;
    /** Teto de obras por chamada em lote: o limite diário ainda vale por cima disto. */
    public static final int MAX_BATCH = 20;

    private static final Duration WINDOW = Duration.ofHours(24);

    private final WorkRepository workRepository;
    private final WorkPartRepository partRepository;
    private final WorkEnrichmentRepository enrichmentRepository;
    private final MediaCollectionRepository collectionRepository;
    private final CollectionWorkRepository collectionWorkRepository;
    private final UserMediaRepository userMediaRepository;
    private final WorkEnrichmentPromptBuilder promptBuilder;
    private final WorkEnrichmentResponseParser parser;
    private final WorkService workService;
    private final AuthService authService;
    private final TransactionTemplate transaction;
    private final ObjectProvider<LlmProvider> llmProvider;

    /** Se o recurso existe neste ambiente e quanto resta do limite de quem perguntou. */
    public EnrichmentQuotaDTO quota() {
        User user = authService.authenticated();
        boolean enabled = llmProvider.getIfAvailable() != null;
        int limit = dailyLimit(user);
        return new EnrichmentQuotaDTO(enabled, remaining(user, limit), limit);
    }

    /**
     * Enriquece uma obra da biblioteca de quem pediu. A obra é global, mas o gatilho não: pedir
     * para uma obra que a pessoa não acompanha seria pagar pela curadoria do catálogo alheio.
     */
    public EnrichmentResultDTO enrichFromLibrary(Long workId) {
        User user = authService.authenticated();
        if (!isAdmin(user) && userMediaRepository.countByUserIdAndWorkId(user.getId(), workId) == 0)
            throw new ForbiddenException("This work is not in your library.");
        return enrich(workId, user);
    }

    /** O lote do admin: uma chamada ao modelo por obra, parando quando o limite diário acaba. */
    public List<EnrichmentResultDTO> enrichBatch(List<Long> workIds) {
        User user = authService.authenticated();
        List<EnrichmentResultDTO> results = new ArrayList<>();
        for (Long workId : workIds.stream().distinct().limit(MAX_BATCH).toList()) {
            try {
                results.add(enrich(workId, user));
            } catch (AIRateLimitException e) {
                log.info("Enrichment batch stopped at the daily limit after {} works", results.size());
                break;
            } catch (RuntimeException e) {
                log.warn("Enrichment of work {} failed: {}", workId, e.getClass().getSimpleName());
            }
        }
        return results;
    }

    /**
     * A chamada ao modelo acontece <b>fora</b> de transação: segurar a conexão do banco por vinte
     * segundos de rede é o jeito de esgotar o pool. O que precisa de transação é o antes (ler a
     * obra com os nomes) e o depois (gravar o custo e aplicar), cada um no seu bloco.
     */
    private EnrichmentResultDTO enrich(Long workId, User user) {
        LlmProvider provider = llmProvider.getIfAvailable();
        if (provider == null)
            throw new AIUnavailableException("The AI features are not configured.");

        var request = transaction.execute(s -> {
            Work work = find(workId);
            if (enrichmentRepository.enrichedRecently(workId, Instant.now().minus(Duration.ofDays(CACHE_DAYS))))
                return new Prepared(null, new EnrichmentResultDTO(workService.toDTO(work), List.of(), true));
            if (remaining(user, dailyLimit(user)) <= 0)
                throw new AIRateLimitException("Daily limit of AI updates reached. Try again later.");
            return new Prepared(promptBuilder.build(work), null);
        });

        if (request.cached() != null) return request.cached();

        LlmResponse response = provider.generateJson(request.request());
        EnrichedWork enriched = parser.parse(response.json());

        return transaction.execute(s -> {
            Work work = find(workId);
            record(work, user, response);
            List<String> filled = apply(work, enriched);
            log.info("Work {} enriched by user {}: filled {}", workId, user.getUsername(), filled);
            return new EnrichmentResultDTO(workService.toDTO(work), filled, false);
        });
    }

    /** O pedido pronto, ou a resposta de cache que dispensa ir ao modelo. */
    private record Prepared(LlmRequest request, EnrichmentResultDTO cached) {}

    private Work find(Long workId) {
        return workRepository.findById(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Work not found."));
    }

    /** Grava o custo antes de aplicar: a chamada já aconteceu, mesmo que nada dela sirva. */
    private void record(Work work, User user, LlmResponse response) {
        WorkEnrichment enrichment = new WorkEnrichment();
        enrichment.setWork(work);
        enrichment.setRequestedBy(user);
        enrichment.setModel(response.model());
        enrichment.setInputTokens(response.inputTokens());
        enrichment.setOutputTokens(response.outputTokens());
        enrichmentRepository.save(enrichment);
    }

    /** Aplica só o que falta e devolve o nome dos campos que foram preenchidos. */
    private List<String> apply(Work work, EnrichedWork enriched) {
        List<String> filled = new ArrayList<>();

        if (work.getReleaseYear() == null && enriched.releaseYear() != null) {
            work.setReleaseYear(enriched.releaseYear());
            filled.add("releaseYear");
        }
        if (work.getOriginalLanguage() == null && enriched.originalLanguage() != null) {
            work.setOriginalLanguage(enriched.originalLanguage());
            filled.add("originalLanguage");
        }
        if (isNextReleaseStale(work) && enriched.nextReleaseDate() != null) {
            work.setNextReleaseDate(enriched.nextReleaseDate());
            filled.add("nextReleaseDate");
        }
        if (addMissingTitles(work, enriched.titles())) filled.add("titles");
        workRepository.save(work);

        if (addParts(work, enriched.parts())) filled.add("parts");
        if (linkToExistingCollection(work, enriched.collectionName())) filled.add("collection");
        return filled;
    }

    /** Vazia, ou com uma data que já passou: nos dois casos o dado está velho. */
    private boolean isNextReleaseStale(Work work) {
        return work.getNextReleaseDate() == null || work.getNextReleaseDate().isBefore(LocalDate.now());
    }

    /** Só idioma que ainda não tem nome: o nome que já está lá foi escolhido por uma pessoa. */
    private boolean addMissingTitles(Work work, List<WorkTitleDTO> titles) {
        boolean changed = false;
        for (WorkTitleDTO candidate : titles) {
            boolean exists = work.getTitles().stream().anyMatch(t -> t.getLanguage() == candidate.language());
            if (exists) continue;
            WorkTitle title = new WorkTitle();
            title.setWork(work);
            title.setLanguage(candidate.language());
            title.setTitle(candidate.title());
            work.getTitles().add(title);
            changed = true;
        }
        return changed;
    }

    /** Só numa obra sem nenhuma parte: juntar com uma lista feita à mão daria número repetido. */
    private boolean addParts(Work work, List<EnrichedPart> parts) {
        if (parts.isEmpty() || partRepository.countByWorkId(work.getId()) > 0) return false;
        partRepository.saveAll(parts.stream().map(p -> {
            WorkPart part = new WorkPart();
            part.setWork(work);
            part.setKind(p.kind());
            part.setPosition(p.position());
            part.setName(p.name());
            part.setStartDate(p.startDate());
            part.setEndDate(p.endDate());
            return part;
        }).toList());
        return true;
    }

    /**
     * Liga a obra a uma coleção que já existe, pelo nome canônico. Coleção nova não nasce daqui:
     * criar linha pública a partir da resposta do modelo é exatamente o que a regra de IA do
     * projeto não permite, e quem cria coleção é uma pessoa.
     */
    private boolean linkToExistingCollection(Work work, String collectionName) {
        if (collectionName == null) return false;
        Optional<MediaCollection> found = collectionRepository.findByCanonicalName(collectionName);
        if (found.isEmpty()) return false;

        MediaCollection collection = found.get();
        boolean alreadyIn = collection.getWorks().stream()
                .anyMatch(link -> link.getWork().getId().equals(work.getId()));
        if (alreadyIn) return false;

        CollectionWork link = new CollectionWork();
        link.setCollection(collection);
        link.setWork(work);
        link.setPosition(collection.getWorks().size() + 1);
        collectionWorkRepository.save(link);
        return true;
    }

    private int dailyLimit(User user) {
        return isAdmin(user) ? ADMIN_DAILY_LIMIT : USER_DAILY_LIMIT;
    }

    private int remaining(User user, int limit) {
        long used = enrichmentRepository.countByRequestedByIdAndCreatedAtAfter(user.getId(), Instant.now().minus(WINDOW));
        return (int) Math.max(0, limit - used);
    }

    private boolean isAdmin(User user) {
        return user.hasRole(RolesENUM.ADMIN.getValue());
    }
}
