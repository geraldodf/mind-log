package com.mindlog.services.work.enrichment;

import com.mindlog.data.dtos.enrichment.EnrichedPart;
import com.mindlog.data.dtos.enrichment.EnrichedWork;
import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.TitleLanguage;
import com.mindlog.data.enums.WorkPartKind;
import com.mindlog.services.exceptions.AIResponseParseException;
import com.mindlog.services.recommendation.RecommendationPromptBuilder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Valida a resposta do modelo como dado não confiável. O que não passa em todas as regras é
 * descartado em silêncio, campo a campo: uma temporada estranha não invalida o ano, e campo nenhum
 * vira ação sem passar por aqui.
 */
@Component
@RequiredArgsConstructor
public class WorkEnrichmentResponseParser {

    private static final Pattern LINK = Pattern.compile(
            "(?i)(https?:|://|www\\.|javascript:|data:|\\]\\(|\\b[a-z0-9-]+\\.(com|net|org|io|dev|app|co|xyz|ly|me|tv|info|br|ru|cn|tk)\\b)");
    private static final Pattern LANGUAGE_CODE = Pattern.compile("^[a-zA-Z]{2,3}([-_][a-zA-Z0-9]{2,4})?$");
    private static final int MIN_YEAR = 1800;
    private static final int MAX_YEAR = 2200;
    /** Uma data de próximo lançamento longe demais é chute, não anúncio. */
    private static final int MAX_YEARS_AHEAD = 10;

    private final ObjectMapper mapper;

    public EnrichedWork parse(String json) {
        JsonNode root;
        try {
            root = mapper.readTree(json);
        } catch (JacksonException e) {
            throw new AIResponseParseException("The AI response was not valid JSON.");
        }
        if (root == null || !root.isObject())
            throw new AIResponseParseException("The AI response did not follow the expected format.");

        return new EnrichedWork(
                year(root.get("release_year")),
                language(root.get("original_language")),
                futureDate(root.get("next_release_date")),
                titles(root.get("titles")),
                parts(root.get("parts")),
                cleanText(root.get("collection_name"), WorkEnrichmentPromptBuilder.MAX_TITLE)
        );
    }

    private Integer year(JsonNode node) {
        if (node == null || !node.isInt()) return null;
        int value = node.asInt();
        return value >= MIN_YEAR && value <= MAX_YEAR ? value : null;
    }

    private String language(JsonNode node) {
        String clean = cleanText(node, WorkEnrichmentPromptBuilder.MAX_LANGUAGE);
        return clean != null && LANGUAGE_CODE.matcher(clean).matches() ? clean.toLowerCase() : null;
    }

    /** Data de próximo lançamento: só serve a que ainda está por vir e dentro de um horizonte crível. */
    private LocalDate futureDate(JsonNode node) {
        LocalDate date = date(node);
        if (date == null) return null;
        LocalDate today = LocalDate.now();
        return date.isAfter(today) && date.isBefore(today.plusYears(MAX_YEARS_AHEAD)) ? date : null;
    }

    private LocalDate date(JsonNode node) {
        if (node == null || !node.isString()) return null;
        try {
            LocalDate date = LocalDate.parse(node.asString().trim());
            return date.getYear() >= MIN_YEAR && date.getYear() <= MAX_YEAR ? date : null;
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private List<WorkTitleDTO> titles(JsonNode node) {
        List<WorkTitleDTO> result = new ArrayList<>();
        if (node == null || !node.isArray()) return result;
        Set<TitleLanguage> seen = EnumSet.noneOf(TitleLanguage.class);
        for (JsonNode item : node) {
            if (!item.isObject()) continue;
            TitleLanguage language = titleLanguage(item.get("language"));
            String title = cleanText(item.get("title"), WorkEnrichmentPromptBuilder.MAX_TITLE);
            if (language == null || title == null || !seen.add(language)) continue;
            result.add(new WorkTitleDTO(language, title));
        }
        return result;
    }

    private TitleLanguage titleLanguage(JsonNode node) {
        if (node == null || !node.isString()) return null;
        try {
            return TitleLanguage.valueOf(node.asString().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private List<EnrichedPart> parts(JsonNode node) {
        List<EnrichedPart> result = new ArrayList<>();
        if (node == null || !node.isArray()) return result;
        Set<Integer> seen = new HashSet<>();
        for (JsonNode item : node) {
            if (!item.isObject()) continue;
            WorkPartKind kind = kind(item.get("kind"));
            Integer position = position(item.get("position"));
            if (kind == null || position == null || !seen.add(position)) continue;

            LocalDate start = date(item.get("start_date"));
            LocalDate end = date(item.get("end_date"));
            if (start != null && end != null && end.isBefore(start)) end = null;

            result.add(new EnrichedPart(kind, position,
                    cleanText(item.get("name"), WorkEnrichmentPromptBuilder.MAX_TITLE), start, end));
            if (result.size() == WorkEnrichmentPromptBuilder.MAX_PARTS) break;
        }
        return result;
    }

    private WorkPartKind kind(JsonNode node) {
        if (node == null || !node.isString()) return null;
        try {
            return WorkPartKind.valueOf(node.asString().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private Integer position(JsonNode node) {
        if (node == null || !node.isInt()) return null;
        int value = node.asInt();
        return value >= 1 && value <= 999 ? value : null;
    }

    /** Texto que já estaria limpo se o modelo tivesse obedecido: se a higienização mudou algo, descarta. */
    private String cleanText(JsonNode node, int max) {
        if (node == null || !node.isString()) return null;
        String raw = node.asString();
        if (raw.codePoints().anyMatch(Character::isISOControl)) return null;
        String clean = RecommendationPromptBuilder.sanitize(raw, max + 1);
        if (clean.isEmpty() || clean.length() > max) return null;
        String expected = Normalizer.normalize(raw, Normalizer.Form.NFKC).strip().replaceAll("(?U)\\s+", " ");
        if (!clean.equals(expected)) return null;
        if (LINK.matcher(clean).find()) return null;
        return clean;
    }
}
