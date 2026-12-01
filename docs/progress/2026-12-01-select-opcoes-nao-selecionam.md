# 2026-12-01 — `app-select` não selecionava opção com o mouse

**Context:**
- O dono relatou que, em produção (`https://mindlog.daroz.dev`), não conseguia escolher
  *Tipo de Mídia* nem *Status* ao adicionar uma mídia.
- Pediu que a reprodução fosse feita no Google Chrome, na própria produção.

**Reprodução (Chrome, produção, `/media/new`):**
- O painel do `app-select` abre normalmente e mostra as opções.
- Clicar numa opção não faz nada: o painel continua aberto e o gatilho segue no placeholder.
- Instrumentando os eventos no documento:
  - `mousedown` e `mouseup` chegam com `target` no **div do painel**, nunca no `[role="option"]`;
  - **nenhum evento `click` é disparado** — por isso `choose()` nunca roda;
  - `document.elementFromPoint()` no mesmo ponto devolve corretamente o `<span>` da opção,
    ou seja, não há overlay nem `pointer-events` no caminho;
  - `option.click()` programático **funciona** e seleciona o valor.
- Marcando os nós do painel e forçando um ciclo de detecção, todos os `[role="option"]`
  aparecem com `isConnected === false`: **são destruídos e recriados a cada ciclo**.

**Causa:**
- O `*ngFor` das opções do `app-select` não tinha `trackBy`, e as telas montam `[options]`
  em **getters** que devolvem objetos novos a cada chamada
  (`media-form`, `media-list`, `media-detail`, `admin-panel`, `public-profile` — 10 ocorrências).
- Cada opção tem `(mouseenter)="activeIndex = i"`. Mover o mouse sobre o painel dispara um ciclo
  de detecção, o getter devolve um array novo, e sem `trackBy` o `ngFor` recria todos os nós.
  O `mouseenter` dispara de novo no nó recém-criado, realimentando o ciclo.
- Com o nó destruído entre o `mousedown` e o `mouseup`, o navegador não tem um alvo comum
  e **não emite `click`**. O teclado continuava funcionando porque `Enter` chama `choose()` direto.
- Não é regressão de deploy: o defeito existe desde que as opções passaram a vir de getters.

**Decisões (tomadas pelo agente, nenhuma era do dono):**
- Corrigir **no componente da biblioteca** (`shared/ui/select`) e não nas 10 telas: um `trackBy`
  resolve todos os usos de uma vez e protege os próximos.
- Chave do `trackBy`: `` `${option.value}|${option.label}` `` — estável entre recomputações e sem risco
  de colisão nos filtros, que usam `value: undefined` para a opção "Todos".
- Não mexer nos getters das telas. Eles continuam recriando arrays a cada ciclo (desperdício, não defeito),
  e memoizá-los em 10 lugares seria escopo além do pedido.
- `app-segmented-control` tem o mesmo `*ngFor` sem `trackBy` e também recebe getters
  (`visibilityOptions`, `tabOptions`), mas **não falha**: não tem `(mouseenter)`, então o `click`
  é entregue antes da recriação. Deixado como está — ver "Open items".

**Progress:**
- `mind-log-web/src/app/shared/ui/select/select.component.ts`: `trackBy: trackOption` no `*ngFor`
  das opções + método `trackOption` com o comentário explicando o porquê.
- Nenhum outro arquivo alterado.
- `npm run build` passa (os 7 avisos de `::view-transition` são pré-existentes).
- Validado no navegador embutido, com `ng serve` na 44000 contra um stub local da API
  (só GET de `media-types` e `statuses`; token fake no `localStorage`):
  - com o `trackBy`: tipo e status selecionam no clique do mouse, e por teclado (setas + Enter);
  - removendo o `trackBy` no mesmo ambiente, o clique volta a falhar — causalidade confirmada;
  - recolocado o `trackBy`, voltou a funcionar. Sem erros no console.

**Open items:**
- Decidir se vale adicionar `trackBy` também em `segmented-control`, `pagination`, `rating-stars`,
  `password-requirements` e `skeleton` — hoje nenhum apresenta defeito, é higiene.
- Os getters de `*Options` nas telas continuam alocando a cada ciclo de detecção.

**Next step:**
- Commit não foi feito (o dono revisa o diff antes). Depois do commit, publicar em produção.
