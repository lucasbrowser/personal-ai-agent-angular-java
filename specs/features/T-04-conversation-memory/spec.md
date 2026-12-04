# SPEC-T-04 — Conversas e memória

## Identificação e status

- ID: T-04
- Status: Reconstrução documental retrospectiva; não representa aceite histórico.
- Tipo: reconstrução retrospectiva
- Responsável: Não comprovado.
- Data e revisão: Reconstruída com base nos commits T-04 visíveis de 2026-11-04 a 2026-12-03 e no estado atual; não é data de spec original.
- Proveniência das informações: código, migrations, testes, documentos e histórico Git disponíveis.

> Não foi localizado um SDD original aprovado para T-04. Os rótulos de subetapas abaixo organizam evidências e não provam que cada subdivisão teve spec, plano ou aceite formal independente.

## Contexto e problema

O Jarvis precisava armazenar conversas e mensagens vinculadas ao usuário autenticado, fornecer APIs para histórico e memórias editáveis e aproveitar esse material no contexto das sessões de voz. O histórico Git mostra a persistência em `95e72ea`, APIs de conversa em `39f08dc`, APIs de memória em `43df923` e preparação de turno/contexto em `d442d81`. Integração de resposta assistente e interface de histórico aparece em `cbf21b6`; retomada e hardening WebRTC vieram depois.

Este documento descreve o que está implementado e os limites observados. Não converte prompts de tarefa em evidência de conclusão ou execução de testes.

## Objetivos reconstruídos

- Persistir conversas, mensagens e memórias em PostgreSQL com constraints e isolamento por proprietário.
- Disponibilizar APIs autenticadas de leitura/escrita para conversas, mensagens e memórias.
- Persistir transcrições de usuário e assistente com metadados definidos pelo backend e deduplicação quando há chave externa.
- Selecionar histórico recente e memórias ativas dentro de limites antes de solicitar resposta de voz.
- Apresentar e recuperar histórico no Angular, inclusive após reload, e permitir iniciar nova sessão Realtime associada a conversa selecionada.

## Fora de escopo / não implementado comprovadamente

- Extração automática de fatos/memórias das conversas. O enum `CONVERSATION_EXTRACTED` e a constraint de origem não implementam um extrator; criação via API atual é `USER_PROVIDED`.
- Busca semântica, embeddings, pgvector, sumarização ou ranking vetorial.
- Prova criptográfica de que transcrição recebida do navegador foi emitida pela OpenAI.
- Alterar o status de conversa via endpoint: não foi encontrado caminho de serviço/API que transicione `ACTIVE` para `COMPLETED`.
- Endpoint de atualização de título/conversa: API atual oferece criação, leitura, listagem e exclusão; não foi encontrado PUT/PATCH de conversa.
- Presumir que rótulos T-04.1, T-04.2.1 etc. foram fases formalmente aprovadas.

## Usuários e cenários

| Usuário/ator | Cenário | Resultado esperado |
|---|---|---|
| Usuário autenticado | Cria e consulta conversas/mensagens | Somente registros próprios são acessíveis; mensagens são ordenadas cronologicamente e paginadas. |
| Usuário autenticado | Cria/edita/desativa/exclui memória | Proveniência e confiança não são editáveis pelo contrato comum; operações são isoladas por usuário. |
| Browser de voz autenticado | Envia transcrição final de turno | Backend persiste role/source fixos, deduplica chave e devolve contexto recente e memórias ativas limitadas. |
| Usuário | Recarrega Home ou seleciona conversa | Frontend valida ID contra listagem autenticada, carrega mensagens e só então permite usar a seleção para uma nova sessão de voz. |

## Estado atual do sistema

- Persistência: Flyway V3 cria `jarvis.conversations`, `jarvis.conversation_messages` e `jarvis.long_term_memories`; JDBC explícito (`JdbcTemplate`) é usado nos repositórios.
- Conversas: propriedade por `user_id`; estado `ACTIVE`/`COMPLETED`; title opcional; `created_at`, `updated_at`, `last_message_at`. Mensagens são `USER`/`ASSISTANT`, com sources de transcrição Realtime, conteúdo texto, chave externa opcional e timestamp.
- Memórias: categoria/conteúdo, status `ACTIVE`/`INACTIVE`, confidence decimal opcional, source type e conversa fonte opcional, timestamps e `last_used_at`. API cria somente memórias `USER_PROVIDED`; `CONVERSATION_EXTRACTED` não prova extração automática.
- Integridade de memória: migration restringe valores de `source_type` e valida owner da conversa-fonte, mas não exige que `CONVERSATION_EXTRACTED` e `source_conversation_id` sejam definidos juntos.
- Backend: controllers extraem UUID do principal JWT e serviços/repositórios filtram por proprietário. FK composta vincula mensagem/conversa ao mesmo dono. Exclusão de conversa remove mensagens em cascade e limpa `source_conversation_id` mantendo memória.
- Voz/contexto: `/voice-turns` persiste transcrição final de usuário e retorna mensagens recentes, memórias ativas e orçamento; browser injeta o contexto e envia `response.create` após confirmação. Resposta assistente usa endpoint próprio e chave idempotente. O texto do browser não é autenticado criptograficamente como saída OpenAI.
- Frontend: listagem inicial paginada de 20 conversas; mensagens carregadas em páginas de 100; ordenação cronológica; seleção local não sensível validada contra resposta autenticada; recuperação após F5; troca de sessão protegida por `sessionEpoch` na implementação atual.
- Limitação provável da interface: o painel de histórico carrega mensagens por HTTP e não foi encontrada inscrição dele em eventos de voz para atualizar a página aberta em tempo real; a transcrição local é exibida pelo componente de voz. Inferência do fluxo atual; não comprovada por teste manual.
- Lacunas: nenhum resultado histórico de testes/build foi encontrado. Não há registro de validação manual atual neste trabalho. Status COMPLETED e `last_used_at` não têm fluxo de atualização identificado.

## Requisitos funcionais reconstruídos

| ID | Grupo/evolução | Requisito | Proveniência | Prioridade |
|---|---|---|---|---|
| FR-01 | T-04.1 persistência | Conversa e mensagem devem ser persistidas com UUID, owner, timestamps e constraints de domínio. | Implementação inicial comprovada em `95e72ea`. | Alta |
| FR-02 | T-04.1 persistência | Repositórios devem oferecer consulta de propriedade, páginas e timeline ordenada. | Implementação inicial comprovada em `95e72ea`/`39f08dc`. | Alta |
| FR-03 | T-04.1 persistência | Repetição de externalEventId não deve inserir mensagem duplicada quando a chave está presente. | Implementação no índice/SQL; APIs consolidam resposta idempotente posteriormente. | Alta |
| FR-04 | T-04.2.1 conversas | Usuário autenticado pode criar, listar, obter conversa, obter mensagens, criar mensagem, persistir transcript do assistente e excluir conversa. | Evolução posterior comprovada em `39f08dc` e `cbf21b6`. | Alta |
| FR-05 | T-04.2.2 memórias | Usuário pode criar, filtrar/listar, obter, atualizar campos editáveis e excluir somente memórias próprias. | Evolução posterior comprovada em `43df923`. | Alta |
| FR-06 | T-04.4 contexto | Cada turno final do usuário deve ser persistido antes de a resposta ser solicitada; repetição de chave retorna mensagem já persistida. | Evolução posterior comprovada em `d442d81`. | Alta |
| FR-07 | T-04.4 contexto | Contexto seleciona mensagens recentes da conversa e memórias ativas do usuário, limita contagens/caracteres e preserva ordem cronológica das mensagens retidas. | Evolução posterior comprovada em `d442d81` e ajuste `1c5f1f5`. | Alta |
| FR-08 | T-04.4 resposta assistente | Persistir transcrição final informada pelo browser como role/source definidos pelo backend, com chave externa estável e exibição após confirmação. | Evolução posterior comprovada no código/commit `cbf21b6`; status completed é filtrado no frontend, não provado pelo backend. | Alta |
| FR-09 | T-04.4.3 histórico | Carregar e paginar lista/mensagens, selecionar conversa, restaurar após F5 e validar seleção contra o usuário autenticado. | Evolução posterior comprovada em `cbf21b6`. | Alta |
| FR-10 | T-04.4.3.2 retomada | Nova sessão Realtime usa conversa selecionada sem mudar a associação da sessão ativa quando seleção da UI muda. | Evolução posterior comprovada em `0d97721`. | Alta |
| FR-11 | T-04.4.3.2 concorrência | Tentativas canceladas e recursos/callbacks tardios não podem assumir o estado de sessão nova; tracks obtidas tardiamente devem ser paradas. | Evolução posterior comprovada em código e specs `0d97721`/`8510b9c`. | Alta |
| FR-12 | Memória automática | Criar/extrair memória automaticamente de conversa. | Não comprovado; não tratar como requisito entregue. | — |

## Requisitos não funcionais

| ID | Requisito verificável | Proveniência | Método de validação |
|---|---|---|---|
| NFR-01 | Persistência usa PostgreSQL e Spring JDBC, sem JPA para estes módulos. | Estado atual confirmado. | Inspecionar migration e repositórios. |
| NFR-02 | Tamanho de página default 20 e máximo 100; offset é derivado de página/tamanho. | Estado atual confirmado. | Controllers/services e testes API. |
| NFR-03 | Mensagens são ordenadas por `created_at, id`; página de contexto recupera os N mais recentes e os devolve em ordem cronológica. | Estado atual confirmado. | SQL do repositório e teste de timeline/contexto. |
| NFR-04 | Contexto respeita configuração por request/processo: 20 mensagens, 10 memórias, 12.000 caracteres por defaults; limites de configuração são validados no selector. | Estado atual confirmado. | Properties e testes de integração. |
| NFR-05 | Duplicação é contida por índice único parcial no banco mais `ON CONFLICT DO NOTHING`; resposta de repetição não atualiza timestamps da conversa. | Estado atual confirmado. | V3, repositório e testes de idempotência. |
| NFR-06 | Frontend ignora resultados assíncronos obsoletos de carregamento e sessão conforme generation/request ID/session epoch. | Evolução posterior comprovada. | Specs de histórico/WebRTC; execução não comprovada. |

## Segurança e privacidade

- Identidade/autorização: `user_id` é derivado do subject JWT no controller; não é aceito no body da API. Queries e mutações filtram por owner. Foreign/missing IDs retornam not found para evitar revelar existência.
- Integridade: composite FK de mensagem exige par conversa/owner correto; composite FK de memória fonte exige conversa do mesmo dono. Checks restringem status, role/source e confidence.
- Dados sensíveis: conteúdo de transcrição e memória é dado pessoal em texto no PostgreSQL; não é enviado ao browser como áudio/credencial. O browser armazena somente ID de conversa selecionada em localStorage, não JWT/refresh token.
- Integração: evento/transcrição informados pelo browser não são prova criptográfica da OpenAI. Backend fixa role/source, mas endpoint de assistant transcript não recebe atestado do status `response.done`; usuário autenticado ainda pode submeter texto arbitrário sob sua conta.
- Retenção/exclusão: exclusão de usuário cascade em conversas/memórias; exclusão de conversa cascade em mensagens e desvincula memory source. Exclusão manual de memória é física.
- Limites: sem extração automática, controle de retenção/expurgo, criptografia de conteúdo em nível de aplicação ou atualização de `last_used_at` observada.
- Integridade não imposta pelo schema: associação semântica entre `source_type` e `source_conversation_id` não tem constraint cruzada.

## Contratos e integrações

Todas as rotas de conversa/memória exigem JWT pela configuração de segurança global. Os IDs de usuário vêm do principal autenticado.

| Método/caminho | Contrato e regras observadas |
|---|---|
| `POST /api/v1/conversations` | Cria conversa do owner; corpo opcional com title. Resposta 201 e Location. |
| `GET /api/v1/conversations?page=0&size=20` | Página de conversas próprias; página mínima 0, tamanho 1–100. Ordenação `updated_at DESC, id`. |
| `GET /api/v1/conversations/{id}` | Detalhe somente do owner. |
| `GET /api/v1/conversations/{id}/messages?page=0&size=20` | Mensagens próprias/da conversa, cronológicas, página 0–N e tamanho até 100. |
| `POST /api/v1/conversations/{id}/messages` | Cria mensagem somente `USER` + `REALTIME_USER_TRANSCRIPT`; content não vazio até 20.000 chars; event id opcional até 200 chars. |
| `POST /api/v1/conversations/{id}/assistant-transcripts` | Persiste content até 20.000 chars e event id obrigatório até 200; server define role `ASSISTANT` e source correspondente; duplicata retorna original. |
| `POST /api/v1/conversations/{id}/voice-turns` | Recebe content final até 20.000 e event id obrigatório até 200; transação persiste USER e responde mensagem criada/reutilizada + contexto/budget. Campos desconhecidos são rejeitados. |
| `DELETE /api/v1/conversations/{id}` | Exclui somente do owner; mensagem cascata e memory source fica null via FK. Não existe PUT/PATCH de conversa encontrado. |
| `POST /api/v1/memories` | Cria ACTIVE/USER_PROVIDED; category e content obrigatórios; não aceita owner/confidence/source/status como controlados pelo cliente. |
| `GET /api/v1/memories?page=0&size=20&category=&status=` | Lista pageada até 100, filtros category (máx. 50) e status opcionais. |
| `GET /api/v1/memories/{id}` | Lê somente memória do owner. |
| `PUT /api/v1/memories/{id}` | Atualiza category, content, status; confidence/source/sourceConversationId/timestamps de criação não entram no DTO. |
| `DELETE /api/v1/memories/{id}` | Exclusão física apenas da memória do owner. |

## Critérios de aceitação reconstruídos

| ID | Dado / quando / então | Componente e teste existente | Resultado comprovado |
|---|---|---|---|
| AC-01 | Owner grava conversa/mensagem/memória; consultas de outro owner não retornam seus dados. | Repositórios, FK e testes `ConversationMemoryRepositoryIntegrationTest`, controller integration tests. | Código/teste existentes; execução histórica não comprovada. |
| AC-02 | Migrações V1–V3 são aplicadas a PostgreSQL 17 com constraints/indexes. | `ConversationMemoryRepositoryIntegrationTest.appliesAllMigrationsAndCreatesExpectedTablesAndIndexes`. | Execução histórica não comprovada. |
| AC-03 | Mensagens são retornadas cronologicamente e duplicatas com mesma chave não criam segunda linha nem avançam timestamp. | `ConversationMessageControllerIntegrationTest`, `VoiceTurnControllerIntegrationTest`. | Execução histórica não comprovada. |
| AC-04 | CRUD memória conserva provenance/confidence ao atualizar campos editáveis e impede acesso de terceiro. | `MemoryControllerIntegrationTest`. | Execução histórica não comprovada. |
| AC-05 | Voice turn persiste a entrada antes da resposta e devolve contexto owner-scoped dentro do limite. | `VoiceTurnControllerIntegrationTest` e specs WebRTC. | Execução histórica não comprovada. |
| AC-06 | Histórico é restaurado após F5 somente se ID estiver na lista autenticada; mensagens ordenadas e paginadas. | Specs `conversation-history.component.spec.ts`, `home.component.spec.ts`. | Execução histórica não comprovada. |
| AC-07 | Evento assistant só é exibido após resposta `completed` e confirmação backend; chave estável retenta sem duplicar. | Specs events/WebRTC/conversation service e assistant API integration. | Evento completo é checado no cliente; backend confia em texto submetido por browser. Execução não comprovada. |
| AC-08 | Cancelamento de sessão e stream tardio não contaminam sessão nova e liberam tracks. | Specs `voice-webrtc.service.spec.ts` para stop/streams/async SDP. | Testes existentes; execução não comprovada. |

## Cenários de teste

- Unitários: repositórios/services de contexto, DTOs/validação e seleção cronológica/budget.
- Integração: Testcontainers PostgreSQL 17, migrações, constraints, controllers, paginação, owner isolation, exclusão/SET NULL, deduplicação e transações.
- Interface/fluxo: lista vazia/erro, seleção/restauração F5, paginação, não criar conversa nem iniciar microfone na carga inicial.
- Voz/concor­rência: transcript antes/depois de `response.done`, eventos duplicados/fuera de ordem, retry estável, turnos consecutivos, switch de conversa, cancelamento de getUserMedia/SDP e callbacks antigos.
- Segurança: JWT obrigatório, foreign IDs mascarados como 404, owner de body ignorado/não aceito, role/source fixos no endpoint assistant.

## Dependências e restrições

- Dependências confirmadas: PostgreSQL 17/Flyway, Spring JDBC, Spring Security/JWT, Angular HttpClient/RxJS/signals, autenticação T-02, sessão OpenAI/WebRTC T-03.
- Restrições: não usar JPA, Redis, Kafka, embeddings ou pgvector; persistir texto final, não áudio/SDP; manter migrations versionadas e proprietário do JWT.
- Compatibilidade: V3 segue V1/V2. Não foi identificado script de rollback operacional; migração já aplicada não deve ser alterada.

## Hipóteses e questões em aberto

| Item | Tipo | Como confirmar | Estado |
|---|---|---|---|
| T-04.1 / 4.2.1 / 4.2.2 / 4.4 foram fases formalmente aprovadas com esses IDs? | Pergunta | Artefatos/aprovações externas aos commits. | Não comprovado; commits dão marcos técnicos, não aprovação. |
| A aplicação em produção usa mesmos limites/configuração defaults? | Pergunta | Inspecionar configuração de deployment sem expor segredos. | Não comprovado. |
| Há extração automática de memória em algum serviço externo não presente no repositório? | Pergunta | Investigar integrações fora do workspace. | Não identificada no código atual; API cria USER_PROVIDED. |
| Há execução histórica das suítes/validação manual de voz? | Pergunta | Logs de CI, relatórios ou registros contemporâneos. | Não encontrada nesta auditoria. |
| Conversa é marcada COMPLETED ou memória recebe `last_used_at` em execução não observada? | Pergunta | Buscar código/runtime externo. | Nenhum caminho no código inspecionado atual. |

## Aprovação

- Escopo aprovado por: Não comprovado historicamente.
- Data: Não comprovada.
- Decisões/condições: reconstrução baseada em commits reais, código e testes; tarefas de prompt não equivalem a execução.
- A próxima fase autorizada é somente: Não aplicável; nenhuma implementação é autorizada por esta documentação.
