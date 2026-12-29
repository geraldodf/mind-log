# 2026-12-29: Cinco defeitos pequenos e antigos

**Contexto**

Fila de pendências, na branch `fix/status-delete-and-small-fixes`: status em uso, Esc dentro de diálogo, calendário,
tipo de mídia em inglês na fusão e mensagens genéricas no catálogo do admin.

**Decisões do agente**

- Status em uso segue o tipo de mídia: 400 com `status_in_use`.
- Os erros do catálogo do admin ganharam código na API (`work_in_use`, `work_merge_type`, `work_name_in_use`,
  `part_position_in_use`, `collection_name_in_use`), porque o site nunca mostra o texto cru da API.
- O mesmo defeito do Esc no calendário e o do tipo em inglês no diálogo de coleção foram corrigidos junto, por estarem em
  código já alterado.

**Progresso**

- API: 194 testes passando. Site: 76 testes passando e build ok. Os testes novos falhavam antes da correção.
- Nada commitado. Não conferido em tela.

**Fora do escopo, sem alterar**

- `media-detail.component.ts` ainda lê `err?.error?.message`, que nunca existe.
- O build avisa `NG8113` (`WorkTitlePipe` importado sem uso no template) nos diálogos de fusão e de coleção.
- O `app-emoji-picker` não fecha no Esc.

**Próximo passo**

- Revisão do diff, teste em tela e decisão sobre commit e publicação.

**Revisão (Kakashi):** liberado. O Armin corrigiu um detalhe: depois do Esc, a lista do campo de busca não reabria ao voltar o foco (`autocomplete.component.ts`).

**Publicação:** `master`, 2026-12-29. Volta: `git revert` do commit e push, sem mudança de banco.
