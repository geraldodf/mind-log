package com.mindlog.data.dtos.profile;

import com.mindlog.data.enums.Recommendation;

import java.util.List;

/**
 * Entrada pública vista por outro usuário: só o que a tela do perfil mostra. Anotações, review,
 * datas e o resto do {@code UserMediaDTO} são do dono e não saem daqui. Campo novo aqui passa a
 * ser visto por qualquer usuário conectado, e a seção 3 da Política de Privacidade lista estes.
 */
public record PublicMediaDTO(
        Long id,
        String title,
        String mediaTypeName,
        String statusName,
        Integer rating,
        List<String> feelings,
        Recommendation recommendation
) {}
