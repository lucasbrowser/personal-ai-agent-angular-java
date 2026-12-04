# PLAN-T-01 — Fundação do Jarvis

## Referência e status

- Especificação relacionada: [spec.md](spec.md)
- Status: Concluído como reconstrução documental; o plano técnico original não foi encontrado.
- Revisão/data: baseado no commit `d45e680` e no estado atual para comparação; sem atribuir data de planejamento original.

> Este plano descreve retrospectivamente a arquitetura visível no snapshot da fundação. Não comprova que este documento ou um plano equivalente tenha sido aprovado antes da implementação.

## Diagnóstico do código existente

- Fluxos e contratos atuais no snapshot T-01: execução de aplicação Spring Boot, consulta de health, inicialização do datasource/Flyway, PostgreSQL local via Compose e scaffold Angular sem rotas de produto.
- Módulos/arquivos relevantes: [`JarvisApplication.java`](../../../backend/src/main/java/com/jarvis/ai/JarvisApplication.java), [`HealthController.java`](../../../backend/src/main/java/com/jarvis/ai/shared/health/HealthController.java), [`application.yml`](../../../backend/src/main/resources/application.yml), [`V1__create_initial_schema.sql`](../../../backend/src/main/resources/db/migration/V1__create_initial_schema.sql), [`docker-compose.yml`](../../../infrastructure/docker-compose.yml), [`pom.xml`](../../../backend/pom.xml), [`package.json`](../../../frontend/package.json), [`init-frontend.ps1`](../../../scripts/init-frontend.ps1).
- Padrões que devem ser preservados ao reconstruir a fundação: backend independente do frontend; configuração por variáveis de ambiente; PostgreSQL em volume nomeado; migration Flyway versionada; scaffold Angular standalone.
- Evidências e lacunas: `d45e680` foi a primeira implementação de bootstrap depois do commit inicial de repositório. O README desse commit contém a seção de escopo T-01 e comandos de execução; comandos não têm resultados registrados.

## Arquitetura proposta

- Componentes e responsabilidades (reconstrução):
  - `JarvisApplication`: bootstrap do Spring Boot.
  - `HealthController`: endpoint HTTP básico de saúde.
  - `application.yml` e perfil `dev`: nome, datasource, Flyway, porta, logging e Actuator.
  - `V1`: cria somente o schema `jarvis`, sem tabelas de domínio.
  - Docker Compose: inicia PostgreSQL 17, mapeia a porta 5432, mantém volume nomeado e verifica prontidão via `pg_isready`.
  - Angular CLI: gera frontend standalone/strict com routing e SCSS; `App` e rotas ainda são scaffold.
- Fluxo principal e fluxos de erro/cancelamento: usuário inicia PostgreSQL; backend conecta ao datasource e executa Flyway; o health controller e Actuator expõem saúde. Separadamente, o frontend inicia via Angular CLI. Falhas de execução não têm evidência histórica nem desenho específico além dos padrões das ferramentas.
- Alternativas consideradas e motivo da escolha: não há registro de alternativas de T-01. A escolha por monólito modular foi registrada no ADR-001 em `d45e680`, que menciona projeto pessoal com escopo incremental; não é possível comprovar se esse ADR precedeu ou formalizou a implementação.

## Componentes e arquivos

| Área/arquivo | Alteração identificada no snapshot T-01 | Justificativa/evidência |
|---|---|---|
| `backend/pom.xml` | Aplicação Maven com Java 21, Spring Boot 4.1.2, Web MVC, Actuator, Validation, JDBC, Flyway, PostgreSQL e starter de testes. | Arquivo criado em `d45e680`; dependências de segurança adicionadas em etapas posteriores. |
| `backend/src/main/java/com/jarvis/ai/JarvisApplication.java` | Ponto de entrada Spring Boot. | Criado em `d45e680`. |
| `backend/src/main/java/com/jarvis/ai/shared/health/HealthController.java` | `GET /api/v1/health` retorna nome, status e timestamp. | Código e README no snapshot T-01. |
| `backend/src/main/resources/application.yml` e `application-dev.yml` | Datasource por variáveis de ambiente/default local, Flyway, porta e configuração de desenvolvimento. | Snapshot `d45e680`; propriedades de domínios posteriores foram acrescentadas depois. |
| `backend/src/main/resources/db/migration/V1__create_initial_schema.sql` | Cria schema `jarvis`. | Snapshot `d45e680`; sem tabelas de negócio. |
| `infrastructure/docker-compose.yml` | Serviço PostgreSQL 17 com volume persistente e healthcheck. | Snapshot `d45e680`; Compose não inicia frontend nem backend. |
| `backend/src/test/java/com/jarvis/ai/shared/health/HealthControllerTest.java` | Teste unitário do retorno do controller. | Snapshot `d45e680`; execução não registrada. |
| `frontend/`, `frontend/src/` | Scaffold Angular 22 com standalone, strict, routing e SCSS; rotas inicialmente vazias. | Arquivos commitados em `d45e680`; conteúdo gerado é scaffold, não interface de produto. |
| `frontend/src/app/app.spec.ts` | Testes scaffold de criação do app e título. | Presente no snapshot; execução não registrada. |
| `scripts/init-frontend.ps1` | Instala CLI se necessário e chama `ng new` com flags da fundação. | Incluído em `d45e680`; execução não registrada. |
| `README.md`, `docs/architecture/overview.md`, `docs/decisions/ADR-001-modular-monolith.md` | Instruções iniciais, overview e decisão de monólito modular. | Presentes no bootstrap; conteúdo atual evoluiu após T-01. |

## Backend e frontend

- Backend: monólito Spring Boot inicial, Java 21, Spring MVC, JDBC e Flyway. Nenhuma autenticação ou API de domínio além do health check aparece no snapshot T-01.
- Frontend: scaffold Angular standalone gerado por script PowerShell; rotas vazias e conteúdo padrão. Não há `HttpClient`, proxy `/api` ou conexão funcional com o backend no snapshot `d45e680`.
- Limites de responsabilidade: frontend e backend iniciados separadamente; Compose provê apenas o banco de dados.

## Banco de dados e migrations

- Alteração necessária: sim (fundação inicial).
- Nova migration e estratégia: `V1__create_initial_schema.sql` cria o schema `jarvis`; o arquivo não define tabelas de domínio. A configuração Flyway usa `classpath:db/migration`.
- Compatibilidade, dados existentes e rollback operacional: não havia modelo de domínio a migrar. Estratégia de rollback não foi documentada nem comprovada.

## Contratos de API e integrações

- Endpoints/eventos afetados: `GET /api/v1/health` e health endpoint do Actuator; sem eventos de frontend.
- Compatibilidade e versionamento: endpoint da aplicação começa sob `/api/v1`; não há compatibilidade com clientes de negócio na fundação.
- Timeouts, retries, idempotência e falhas externas: não aplicáveis ou não documentados no escopo T-01. PostgreSQL é a dependência operacional do datasource.

## Segurança e privacidade

- Autenticação/autorização e propriedade: não existiam no escopo T-01 conforme README do bootstrap; autenticação foi adicionada em commit posterior.
- Validação e dados sensíveis: URL, usuário e senha do datasource podem ser configurados por ambiente; não há evidência de requisitos de segurança detalhados para produção.
- Segredos e logs: nenhuma alegação sobre segredo seguro em produção é feita; defaults locais no snapshot são destinados a desenvolvimento.
- Riscos de confiança entre cliente e servidor: não havia fluxo Angular/API autenticado no snapshot inicial.

## Compatibilidade e operação

- Compatibilidade com clientes/dados existentes: não havia clientes API de domínio nem tabelas de domínio na fundação.
- Configuração e observabilidade: portas e datasource configuráveis; actuator health/info expostos; Compose healthcheck monitora PostgreSQL.
- Implantação e reversão: Compose local somente; Dockerfile backend fornece imagem runtime mas não é acionado pelo Compose. Deploy/reversão não foram documentados como parte da T-01.

## Estratégia de testes

| Cenário/requisito | Tipo de teste | Local | Evidência esperada |
|---|---|---|---|
| Retorno de status, nome e timestamp do health controller | Unitário | `HealthControllerTest` | Asserções sobre o mapa retornado; arquivo existe no snapshot T-01. Execução histórica não comprovada. |
| Criação do componente raiz e renderização do título Angular scaffold | Unitário de frontend | `frontend/src/app/app.spec.ts` | Testes gerados pelo Angular CLI; execução histórica não comprovada. |
| Endpoint HTTP/Actuator e conexão ao datasource | Manual/integração | Instruções README e aplicação local | Nenhum resultado histórico de execução encontrado. |
| PostgreSQL saudável e migration aplicada | Operacional/integração | Docker Compose + backend | Configuração encontrada; execução histórica não comprovada. |

## Riscos e mitigação

| Risco | Probabilidade/impacto | Mitigação/evidência disponível |
|---|---|---|
| Comandos documentados não terem sido executados ou não funcionarem no ambiente original | Desconhecida/alta para afirmar sucesso histórico | Marcar execução como não comprovada; validar somente se uma tarefa futura exigir estado atual. |
| Confundir scaffold atual/evoluído com o frontend original da T-01 | Média/alta | Usar o snapshot `d45e680`; distinguir explicitamente a evolução posterior. |
| Atribuir autenticação, voz ou dados de domínio à fundação | Média/alta | README de `d45e680` os lista para etapas seguintes; excluí-los desta reconstrução. |
| Confundir Dockerfile com serviço iniciado pelo Compose | Baixa/média | Compose histórico contém apenas PostgreSQL; documentar o Dockerfile como runtime não conectado ao Compose. |

## Decisões técnicas

- Decisões que exigem ADR: ADR-001, “Monólito modular”, existe no snapshot `d45e680`; o contexto registra projeto pessoal de escopo incremental e backend Spring Boot organizado por domínio.
- Decisões reversíveis: versões, configuração de desenvolvimento, estrutura do scaffold e estratégia de execução podem evoluir; não inferir que eram princípios permanentes.
- Questões em aberto: não há registro de comparação de alternativas, aprovação formal do ADR ou plano aprovado para T-01.

## Aprovação

- Plano aprovado por: Não comprovado historicamente.
- Data: Não comprovada para aprovação do plano.
- Condições: reconstrução retrospectiva; tarefas de implementação aparentam constar no bootstrap, sem registro de aprovações de fase.
- Autorização da próxima fase (Tasks): Não aplicável; tarefas abaixo são uma reconstrução, não autorização para executar outras etapas.
