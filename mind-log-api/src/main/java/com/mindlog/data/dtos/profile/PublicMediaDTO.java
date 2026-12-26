package com.mindlog.data.dtos.profile;

import com.mindlog.data.dtos.work.WorkTitleDTO;
import com.mindlog.data.enums.Recommendation;

import java.util.List;

/**
 * Entrada pública vista por outro usuário: só o que a tela do perfil mostra. Anotações, review,
 * datas e o resto do {@code UserMediaDTO} são do dono e não saem daqui. Campo novo aqui passa a
 * ser visto por qualquer usuário conectado, e a seção 3 da Política de Privacidade lista estes.
 */
public record PublicMediaDTO(
        Long id,
        /** Nome canônico da obra. */
        String title,
        /** Os nomes da obra nos outros idiomas: dado do catálogo, público como ele. */
        List<WorkTitleDTO> titles,
        String mediaTypeName,
        String statusName,
        Integer rating,
        List<String> feelings,
        Recommendation recommendation
) {}
