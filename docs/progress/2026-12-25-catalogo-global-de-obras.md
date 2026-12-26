# 2026-12-25: Catálogo global de obras, coleções, histórico e enriquecimento por IA

**Contexto**

O dono pediu três coisas, numa sequência só:

1. Os nomes das mídias passam a ser **globais e sempre públicos**, em vários idiomas (pt-BR, inglês
   e japonês), para outras pessoas reusarem e para a busca encontrar em qualquer idioma.
2. Poder **atualizar os dados da mídia com IA** (data de próximo lançamento e afins), pelo admin e
   também pela própria pessoa.
3. **Histórico e relacionamento**: outros filmes da mesma série ou trilogia, temporadas que já
   passaram com as datas, livros da mesma saga.

**Decisões do dono** (respondeu "1" em todas as opções recomendadas)

1. Toda entrada aponta para uma obra do catálogo; quem digita um nome que não existe cria a obra
   ali mesmo, e ela nasce pública.
2. Qualquer usuário cria obra; **só o admin edita e funde duplicatas**.
3. Um **título canônico** (o original) mais traduções por idioma, todas pesquisáveis; a tela mostra
   a do idioma do usuário e cai no canônico quando falta.
4. A IA preenche **dados da obra**, que valem para todos; o usuário dispara para uma obra da
   biblioteca dele, o admin dispara em lote; uma chamada por obra. Consequência aceita:
   `next_release_date` saiu de `user_media` e virou dado da obra.
5. Migração: cada título distinto (ignorando caixa e espaços) **por tipo de mídia** virou uma obra;
   entradas iguais de usuários diferentes apontam para a mesma obra; o título virou nome canônico,
   sem idioma definido.
6. **Temporada é parte da obra**, não obra separada: "Breaking Bad" é uma obra com as temporadas no
   histórico (número, nome opcional, início, fim).
7. **"Histórico" = a linha do tempo da obra**: temporadas com datas, os outros filmes da trilogia na
   ordem, os livros da saga na ordem. Sem registro de quem alterou cada dado.

Plano aprovado em sete passos, **um commit por passo**, executados do 1 ao 7 sem parar.

**Decisões que o agente tomou sozinho** (o dono pediu para decidir e conversar depois)

- **Coleção é entidade própria** (`collections`), com nome canônico e traduções nos mesmos três
  idiomas, ligada às obras por uma tabela com `position`. **Não pertence a um tipo de mídia**,
  porque franquia tem filme, livro e jogo, e a ligação é N:N, porque a mesma obra cabe em mais de
  uma coleção.
- **Nome de temporada ou volume não tem tradução.** A tela monta "Temporada 1" pelo i18n a partir do
  tipo (`SEASON`, `VOLUME`, `PART`) e do número, e só mostra o nome próprio quando a parte tem um.
- **Busca por nome é só por caixa, sem dobra de acento.** Eu havia dito ao dono "sem acento"; mudei
  porque `unaccent` é extensão do Postgres (pode exigir superusuário) e uma coluna normalizada em
  Java divergiria do SQL da migração.
- **Unicidade da obra é (tipo de mídia, `lower(canonical_title)`), sem o ano.** Um remake precisa de
  nome canônico próprio até o admin renomear ou fundir; é isso que mantém o find-or-create
  inequívoco.
- **Leitura do catálogo exige sessão** (não é anônima), porque o perfil público do app já exige.
- **`PublicMediaDTO` levou só `titles`**, não o `WorkSummaryDTO` inteiro, para não alargar um DTO
  deliberadamente estreito que tem teste de privacidade em cima.
- **Fundir duplicata não apaga entrada de ninguém.** Quem tinha as duas obras fica com duas entradas
  da mesma obra e a resposta diz quantas pessoas são: apagar uma apagaria nota, review e datas de
  alguém. As temporadas só passam se a obra que fica não tiver nenhuma.
- **Limite do enriquecimento por IA**: 10 obras por 24 h para quem usa o app e 100 para o admin, que
  cuida do catálogo inteiro; lote de no máximo 20 obras por chamada, que para quando o limite acaba.
  Cache de 7 dias por obra.
- **A IA nunca cria coleção.** O nome de coleção que o modelo devolve só liga a obra a uma coleção
  que já existe; nome que não bate é descartado. Criar linha pública a partir da resposta do modelo
  é o que a regra de IA do projeto não permite.
- **A chamada ao modelo acontece fora de transação** (`TransactionTemplate`), para não segurar
  conexão do banco por vinte segundos de rede.
- **Enriquecimento só preenche lacuna**, com uma exceção: `next_release_date` já vencida é trocada,
  porque está velha por definição.

**Progresso**

Na verificação das migrações contra um Postgres descartável (ver abaixo) apareceu um defeito real na `V7`,
corrigido em `683bde5`: quando duas pessoas digitaram o mesmo título com caixas diferentes ("Dune" e
"dune"), `MIN()` sobre o grupo caixa-insensível devolvia o minúsculo e a obra nascia com o nome em
minúsculas. Agora a obra fica com o nome de quem cadastrou primeiro.

Sete commits, um por passo, todos com `./mvnw -o test` e `npm run build` verdes ao fim:

| Passo | Commit | O que entrou |
|---|---|---|
| 1 | `49985f7` | `works`, `work_titles`, `user_media.work_id`; `V7` migra os títulos, apaga `user_media.title` e move `next_release_date` |
| 2 | `bd69e41` | API do catálogo: busca em qualquer idioma, criar e ler obra |
| 3 | `2eeb9e7` | `app-autocomplete` novo; o título do formulário vira busca no catálogo; pipe `workTitle` nas telas |
| 4 | `ab37e45` | `collections`, `collection_titles`, `collection_works`, `work_parts`; histórico e coleção no detalhe |
| 5 | `ee2a684` | Aba Catálogo no admin: editar obra e temporadas, fundir duplicata, manter coleções |
| 6 | `4d16ebc` | Enriquecimento por IA: `work_enrichments`, prompt, parser, limites, botão e lote |
| 7 | (este) | `V10`: versão nova dos Termos e da Política descrevendo o catálogo público e o enriquecimento |

Testes do backend: 172 passando (eram 116 no começo). Os novos cobrem `WorkService`,
`MediaTypeService`, `MediaCollectionService`, `AdminCatalogService` (fusão e temporadas) e as três
peças da IA, incluindo **títulos maliciosos**: link no nome, caractere de formatação invisível,
tentativa de fechar a etiqueta `</work_data>`, ano impossível, data vencida e número de temporada
repetido.

**O que não foi feito ou não foi verificado**

- As migrações `V1` a `V10` **foram executadas** contra um Postgres descartável em contêiner (porta
  55432), com e sem dados: a aplicação sobe, as dez migrações aplicam e a `V7` agrupa certo (dois
  usuários com o mesmo título viram uma obra só, o mesmo título em outro tipo de mídia vira outra
  obra, a data do próximo lançamento sobe para a obra, nenhuma entrada fica sem `work_id`).
  **O banco do dono não foi tocado:** a senha de desenvolvimento dele não está neste ambiente, e a
  verificação rodou num contêiner novo. A `V7` continua **apagando `user_media.title` e
  `user_media.next_release_date`** depois de copiar: em produção, backup antes.
- **O esquema de saída estruturada do enriquecimento não foi provado contra a Claude API** (nenhum
  teste chama a rede e não há chave aqui). Todo campo é obrigatório e aceita nulo, como no esquema
  das recomendações.
- **Não há tela para o usuário criar coleção.** A API aceita (`POST /v1/collections`), mas o passo 5
  do plano era o admin; criar coleção pela biblioteca não foi pedido.
- A retrospectiva (`RatedMediaDTO`) e as notificações continuam mostrando o **nome canônico**, não o
  traduzido.
- Obras ficam dentro de um tipo de mídia, e tipo personalizado é por usuário: obra criada sob um
  tipo personalizado só é alcançável por quem tem aquele tipo. Conhecido, não resolvido.
- Item aberto herdado da fase anterior: avaliar `track` também em `segmented-control`, `pagination`,
  `rating-stars`, `password-requirements` e `skeleton`.

**Verificação pela API** (além dos 172 testes)

Com a aplicação no ar contra o Postgres descartável: criar obra com tradução em pt-BR e japonês,
criar coleção com duas obras na ordem, gravar parte de obra, e **buscar por "duna" encontrou a obra
cujo nome canônico é "Dune"** — que é a promessa central da feature. Cadastro de conta exigindo o
aceite da versão nova dos documentos também respondeu certo, e `legal_documents` ficou com a versão
2026-12-22 fora do ar e a 2026-12-25 em vigor, uma por tipo.

**QA no navegador** (agente `qa`, navegador embutido)

Primeira passada: reprovou com três defeitos, todos reais e corrigidos em `9155743`.

1. **Criar obra nova não salvava** (bloqueava o passo 3). Escrever `required` junto de
   `formControlName` liga o `RequiredValidator` do Angular, não só o asterisco do rótulo, e o
   controle guarda o **id da obra**, vazio de propósito enquanto a pessoa cria uma. O formulário
   ficava inválido e o botão salvar não fazia nada nem dizia nada. O `app-autocomplete` ganhou
   `requiredMark`.
2. **`GET /v1/works/enrichment` dava 500.** Ler o papel percorria a coleção `roles` LAZY de um
   usuário já destacado, com `open-in-view` desligado. Agora `AuthService.isAdmin` lê o papel por
   consulta, e qualquer chamador fora de transação está seguro.
3. **O painel de sugestões reabria** por cima dos campos de baixo depois de clicar numa sugestão:
   fechar devolve o foco ao campo, e o campo abre no foco quando há texto.

Segunda passada: **aprovado**. Obra nova salva ("Arcane" virou obra e entrada), o asterisco segue
no rótulo, título vazio continua recusado, o painel não reabre (mouse e teclado) e o endpoint do
enriquecimento responde 200 com a IA desligada. Nenhum erro novo de console.

**Próximo passo**

A decisão do dono sobre o deploy, que precisa de backup do banco por causa da `V7`. Nada foi
empurrado.
