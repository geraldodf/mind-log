# 2026-12-22: Termos, Política de Privacidade, aceite e campos do perfil público

**Context:**
- Duas entregas em sequência: `fix/public-profile-fields` (a API entregava anotações, review e datas de obra pública a
  qualquer usuário conectado) e `feat/legal-documents` (criada a partir da primeira).
- Textos aprovados à parte, versão `2026-12-22`, em português e inglês. Modelo de comportamento: Money Matters.

**Decisões do pedido:**
- Aceite obrigatório e versionado no cadastro; conta antiga e conta do Google aceitam antes de usar o app.
- Aceite com usuário, documento, versão e data, sem IP nem navegador; sai junto com a conta.
- A seção 3 da Política passou a listar os campos de uma obra pública. A obra nova continua começando pública.
- `{{CONTROLADOR}}` fica literal até o dono dar o nome.
- Quem não aceita consegue excluir a conta: o pedido também dá lugar a `/perfil`, com um link no diálogo, e volta quando
  a pessoa sai de lá.

**Decisões do agente:**
- `PublicMediaDTO` plano (`mediaTypeName`, `statusName`), como o `RatedMediaDTO`: id, título, tipo, status, nota,
  sentimentos e indicação. Nenhum outro endpoint entregava esses campos de terceiros.
- Textos no banco, em HTML, uma linha por documento e versão com os dois idiomas: um aceite aponta para um texto só.
- Como no Money Matters, a API recusa cadastro sem aceite, mas não barra as demais rotas por aceite pendente; quem segura
  é o pedido de aceite do front. Se a consulta falhar, o app segue e a próxima navegação tenta de novo.
- O pedido some em `/termos-de-uso` e `/politica-de-privacidade`, para a pessoa ler, e volta quando ela sai de lá.
- As boas-vindas esperam o aceite, para nunca haver dois diálogos.
- As páginas têm seletor de idioma: sem sessão não havia outro jeito de chegar ao texto em português.
- `PrivacyPolicyResource` removido. A checagem de saúde do deploy usava aquele endereço e passou para
  `/api/v1/legal/documents`, senão a publicação falharia.

**Progress:**
- API: migrações V5 e V6, `LegalResource`, `LegalDocumentService`, `RecordLegalAcceptance`, `acceptedDocuments` no cadastro.
- Web: páginas públicas, links no login, no cadastro e no perfil, caixa no cadastro, `LegalAcceptanceService` e o diálogo.
  `app-text-link` ganhou `newTab`.
- Provado: teste do perfil público falha no código antigo; 114 testes de API e 45 do web; build de produção; V1 a V6 em
  banco vazio e V5/V6 sobre base com usuários, em PostgreSQL 16 próprio; cadastro recusado sem aceite, parcial e com
  versão antiga; exclusão da conta apaga os aceites; telas em 390 e 1440 px no navegador embutido.
- Não testado: login real com o Google (só a chegada pelo `/auth/callback` com conta sem aceite).
- Correções da revisão: exclusão da conta sem aceitar; sessão vencida não tira mais ninguém de tela pública (a leitura
  dos documentos vai sem token, e o fim da sessão só leva ao login quem está em tela protegida, porque a moldura do app
  também consulta a API); o diálogo fecha quando outra aba já aceitou a versão nova.

**Open items:**
- O dono precisa definir `{{CONTROLADOR}}` antes de publicar. Se a V6 ainda não foi a produção, troque nela mesma;
  depois, só com versão nova em migração nova.
- Decisão do dono: a obra nova deve continuar começando pública?

**Next step:**
- Revisão do dono e publicação das duas entregas juntas.
