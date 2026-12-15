# Mind Log

Plataforma para registrar e acompanhar o que você consome: livros, filmes, séries, jogos e qualquer tipo de mídia que
você criar. Tem perfis públicos, seguidores, sugestões entre usuários, fila do que ver a seguir, retrospectiva do ano
e recomendações geradas por IA a partir do que você avaliou bem.

No ar em [mindlog.daroz.dev](https://mindlog.daroz.dev/), com acesso livre e gratuito.

## Stack

| Camada | Tecnologias |
|---|---|
| API (`mind-log-api`) | Java 25, Spring Boot 4, Spring Security com JWT e login Google (OAuth2), Spring Data JPA (Hibernate 7), Flyway, PostgreSQL |
| Web (`mind-log-web`) | Angular 22, TypeScript, Tailwind CSS |
| IA | Claude API (SDK oficial da Anthropic para Java), atrás de uma interface própria |
| Entrega | Docker, GitHub Actions com testes e deploy por SSH em VPS própria |

## Arquitetura

```
Navegador ──> mind-log-web (Angular) ──> mind-log-api (Spring Boot) ──> PostgreSQL
                                                │
                                                └──> provedor de IA (LlmProvider -> Claude API)

push na master ──> GitHub Actions: testes (api e web) ──> SSH na VPS ──> docker build com a tag do commit + docker compose up ──> confere se API e web respondem
```

A API é organizada por camadas: `resources` (controllers REST), `services` (regras), `repositories` (Spring Data) e
`infra` (segurança e IA). O esquema do banco é versionado em migrações do Flyway.

## Decisões técnicas

- **Provedor de IA trocável.** O sistema só conhece a interface `LlmProvider`; provedor e modelo vêm de configuração.
  Trocar de provedor é uma nova implementação, sem mexer em regra de negócio. Sem chave configurada, o recurso se
  desliga sozinho e a tela esconde a seção.
- **Texto do usuário é dado, nunca instrução.** Títulos da biblioteca vão ao modelo higienizados e dentro de um bloco
  de dados, com instrução fixa separada. A resposta é restrita por JSON Schema e validada de novo no servidor
  (`RecommendationResponseParser`): o que não valida é descartado e nada que vem do modelo vira ação.
- **Cota de IA sem corrida.** São 3 gerações de recomendação por usuário a cada 24 h. A contagem é feita com lock
  pessimista na linha do usuário, então dois cliques simultâneos não passam do limite. Biblioteca sem mudança devolve
  o cache, sem chamar o modelo.
- **Importação com limites.** Importar do Letterboxd ou do MyAnimeList aceita no máximo 5.000 entradas e 20 MB
  descompactados (`ImportLimits`), para um arquivo malicioso não derrubar a API.
- **Sessão do banco curta.** `spring.jpa.open-in-view=false`: a consulta acontece no serviço, nunca na serialização
  da resposta.
- **Virtual threads desligadas de propósito.** No Java 25 elas ainda podem prender na inicialização de classes, e esta
  carga não ganha nada com elas.

## Como rodar

Tudo junto com Docker (banco, API e web, com segredos descartáveis só para uso local):

```bash
docker compose -f docker-compose.local.yml up -d --build
# web: http://localhost:4201   api: http://localhost:8080/api
```

Ou cada parte separada:

```bash
# API (Java 25)
cd mind-log-api
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Web
cd mind-log-web
npm install
npm start   # http://localhost:4200
```

As recomendações por IA só ligam com a variável `ANTHROPIC_API_KEY` definida.

## Testes

```bash
cd mind-log-api && ./mvnw test   # JUnit e Mockito; nenhum teste chama a rede (a IA é simulada)
cd mind-log-web && npm test      # Karma e Jasmine
```

Os dois rodam no GitHub Actions antes de cada deploy: se algum teste falhar, nada é publicado. Cada imagem Docker
leva o commit de onde saiu, o que permite rastrear e voltar uma versão.

## Limitações conhecidas

Pontos que conheço e que ficaram para depois, com o caminho de cada um:

- **Emissor do token.** O JWT grava como emissor a URL da requisição, e a validação não confere o emissor. O caminho é
  um emissor fixo, conferido na validação; a troca vai pedir novo login de todos os usuários uma vez.
- **Tokens no `localStorage`.** O front guarda o access token e o refresh token no `localStorage`, ao alcance de um
  script injetado. O caminho é levar o refresh token para um cookie `HttpOnly` com `SameSite`.
- **Cota sem teste de integração.** O lock que segura a cota de recomendações (3 a cada 24 h) não tem teste de
  integração com PostgreSQL de verdade. O caminho é um teste com Testcontainers que dispare várias gerações ao mesmo
  tempo para o mesmo usuário e confira que só 3 passam.

## Como foi feito

O código foi escrito com apoio de agentes de IA (Claude Code). A arquitetura e as decisões técnicas descritas acima
são minhas, e cada mudança passa pela minha revisão antes de entrar no repositório.
