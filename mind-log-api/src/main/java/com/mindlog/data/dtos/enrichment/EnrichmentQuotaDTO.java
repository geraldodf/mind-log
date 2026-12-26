package com.mindlog.data.dtos.enrichment;

/**
 * Se o recurso existe neste ambiente e quanto resta do limite de quem perguntou. Sem chave de IA
 * configurada, {@code enabled} é falso e a tela não mostra o botão.
 */
public record EnrichmentQuotaDTO(
        boolean enabled,
        int remaining,
        int dailyLimit
) {}
