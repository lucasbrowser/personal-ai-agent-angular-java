# PLAN-T-04 — Conversas e memória

## Referência e status

- Especificação relacionada: [spec.md](spec.md)
- Status: Reconstrução retrospectiva; plano/aceites originais não localizados.
- Revisão/data: commits de `95e72ea` até `8510b9c`, com foco nos marcos listados em [tasks.md](tasks.md); não representa plano original.

> Este artefato reconstitui arquitetura e sequência observadas. Não presume que as subdivisões tenham sido aprovadas como fases formais.

## Diagnóstico do código existente

- Fluxo persistente: controllers autenticados derivam owner do subject JWT; services aplicam validações/regras; repositórios Spring JDBC executam SQL explícito; V3 define schema/constraints.
- Conversas: CRUD parcial (create/read/list/delete, sem update de conversa); mensagens têm timeline estável e chave externa idempotente quando fornecida.
- Memórias: CRUD completo no contrato atual (create/list/get/update/delete); request de criação é manual `USER_PROVIDED`; `CONVERSATION_EXTRACTED` existe no modelo/constraint, mas não há extrator identificado.
- Contexto de voz: `/voice-turns` persiste transcrição de usuário e devolve contexto recente/memórias; Angular insere contexto na sessão e solicita resposta explicitamente depois de confirmações. Transcript final do assistente é enviado em endpoint distinto.
- Histórico: Angular carrega páginas, valida localStorage contra listagem do backend, exibe mensagens e seleciona conversa para sessão nova. `sessionEpoch` e cleanup são proteções posteriores à primeira voz.
- Evidências: V3 + commits `95e72ea`, `39f08dc`, `43df923`, `d442d81`, `725e17f`, `cbf21b6`, `0d97721`, `8510b9c`. A existência de teste não comprova execução.

## Arquitetura observada

### Modelo de dados

```mermaid
erDiagram
    USERS ||--o{ CONVERSATIONS : owns
    CONVERSATIONS ||--o{ CONVERSATION_MESSAGES : contains
    USERS ||--o{ CONVERSATION_MESSAGES : owns
    USERS ||--o{ LONG_TERM_MEMORIES : owns
    CONVERSATIONS o|--o{ LONG_TERM_MEMORIES : provenance
    CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        varchar title
        varchar status
        timestamptz created_at
        timestamptz updated_at
        timestamptz last_message_at
    }
    CONVERSATION_MESSAGES {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        varchar role
        text content
        varchar source
        varchar external_event_id
        timestamptz created_at
    }
    LONG_TERM_MEMORIES {
        uuid id PK
        uuid user_id FK
        varchar category
        text content
        varchar status
        numeric confidence
        varchar source_type
        uuid source_conversation_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz last_used_at
    }
```

O diagrama resume tabelas de domínio de V3 e a relação com `users` criada em V2. `conversation_messages` referencia `(conversations.id, conversations.user_id)` e exige role/source compatíveis. `long_term_memories` referencia usuário e, opcionalmente, `(conversation.id,user_id)`; ao excluir conversa, PostgreSQL põe `source_conversation_id` em NULL e mantém a memória.

A migration valida os valores de `source_type` e o owner da conversa fonte, mas não exige que `CONVERSATION_EXTRACTED` e `source_conversation_id` estejam presentes juntos. Essa associação semântica não é garantida por check constraint.

Índices V3: `idx_conversations_user_updated`; `uq_conversations_id_user_id`; `idx_conversation_messages_timeline`; `uq_conversation_messages_external_event` parcial para event id não nulo; `idx_long_term_memories_user_status_category`; `idx_long_term_memories_source_conversation` parcial.

### Backend e persistência

- `ConversationController` / `ConversationService`: criação, lista, leitura, mensagens, assistant transcript, voice turn e exclusão.
- `ConversationRepository` / `ConversationMessageRepository`: owner-scoped JDBC, paginação/timeline; `ON CONFLICT ... DO NOTHING` para chave externa e atualização temporal da conversa somente quando uma mensagem é criada.
- `MemoryController` / `MemoryService` / `LongTermMemoryRepository`: CRUD owner-scoped, filtros, updates limitados e busca de candidatas ativas para contexto.
- `VoiceTurnPreparationService`: transação envolve persistência user transcript e seleção de contexto; erro no caminho não deve retornar turno pronto sem conclusão transacional.
- `VoiceContextSelectionService`: seleciona mensagens recentes e memórias ativas de usuário; respeita defaults e limites máximos validados; usa aproximadamente 75% do budget para mensagens e o restante para memórias. Retorna mensagens retidas cronologicamente e budget em contagem de caracteres Java, não tokens.
- Erros: advice por módulo traduz not found/invalid/resource conflict e erros gerais em respostas JSON; controller não aceita user ID no body.

### Fluxo de conversa e mensagem

```mermaid
sequenceDiagram
    participant F as Angular
    participant C as ConversationController
    participant S as ConversationService
    participant R as JDBC repositories
    participant DB as PostgreSQL
    F->>C: POST conversa / GET páginas / POST mensagem
    C->>C: Extrai userId do subject JWT
    C->>S: Operação com owner autenticado
    S->>R: Consultar/escrever com conversationId + userId
    R->>DB: SQL parametrizado e constraints V3
    DB-->>R: Linha/resultado
    R-->>S: Domínio
    S-->>C: DTO paginado ou resposta
    C-->>F: HTTP autenticado
```

Mensagens são ordenadas `created_at,id`. O índice parcial só deduplica quando external id não é nulo. Endpoints de voice turn e assistant transcript exigem id; o POST genérico de mensagem permite event id opcional. Em conflito, serviço recupera a mensagem original por conversa/owner/source/event id e responde `created=false`; conteúdo diferente com a mesma chave não substitui a linha original.

### Fluxo de memória

1. `POST /api/v1/memories` recebe apenas category/content; serviço cria owner a partir de JWT, status ACTIVE, confidence null, source USER_PROVIDED e source conversation null.
2. GET pagina/filtra por category/status com ordenação `updated_at DESC,id`.
3. PUT altera category/content/status; não expõe confidence/source/sourceConversationId/createdAt.
4. DELETE remove fisicamente memória própria.
5. Para contexto, serviço seleciona somente ACTIVE do mesmo owner, ordenando confidence DESC NULLS LAST, updated_at DESC, id e limitando por configuração.

Não há caminho automático de extração; `last_used_at` está no schema/domain/response, mas seleção observada não o atualiza.

### Voz, contexto e persistência

```mermaid
sequenceDiagram
    participant B as Browser/Angular
    participant V as VoiceSessionController
    participant O as OpenAI Realtime
    participant C as ConversationController
    participant D as PostgreSQL
    B->>V: POST /voice/sessions (JWT, conversationId)
    V->>D: Validar conversa para owner autenticado
    V->>O: Criar credencial efêmera
    O-->>B: Browser conecta via WebRTC/Data Channel
    B->>C: POST /conversations/{id}/voice-turns (texto final + event id)
    C->>D: Persistir USER (deduplicar)
    C->>D: Selecionar mensagens recentes + memórias ACTIVE do owner
    C-->>B: Mensagem persistida e contexto/budget
    B->>O: Inserir contexto e, após confirmação, enviar response.create
    O-->>B: Eventos e transcrição final
    B->>C: POST /assistant-transcripts (transcript + chave estável)
    C->>D: Persistir ASSISTANT com role/source fixos
    C-->>B: Confirmação idempotente
```

O payload Realtime usa `create_response:false` para que Angular controle quando pedir resposta; esse controle e recuperação de contexto surgem em `d442d81`/`725e17f`, não na primeira implementação T-03. Eventos `response.output_audio_transcript.done` e `response.done` são correlacionados no client; só resposta `completed` é promovida a transcript final para persistência. Backend recebe texto do browser, não status/atestado OpenAI; portanto valida propriedade, campos e source server-side, mas não autentica criptograficamente origem nem status concluído.

### Angular: histórico, seleção e retomada

- `HomeComponent` compõe `ConversationHistoryComponent` e `VoiceAssistantComponent`; o carregamento ocorre no histórico após entrada na Home protegida por auth guard.
- `VoiceConversationService` faz HTTP para lista, mensagens, criação, voice turns e assistant transcripts; retries transitórios usam a mesma chave.
- `ConversationHistoryComponent` busca 20 conversas por página e 100 mensagens por página; oferece load more, estados vazio/loading/erro e mensagens USER/ASSISTANT distintas.
- O painel lê mensagens via HTTP e atualiza a lista local quando seleciona/carrega páginas; não foi identificada assinatura de eventos persistidos de voz no componente. Novas mensagens podem não aparecer ali até nova consulta, embora o componente de voz mantenha a transcrição local.
- `ConversationSelectionService` mantém seleção única reativa e guarda UUID em localStorage não sensível. Na restauração, lista autenticada é percorrida até achar o ID; seleção só é aceita após validação, caso contrário é descartada.
- Request/list generation e selection revision impedem respostas tardias de sobrepor escolha mais recente. Voice assistant captura o `conversationId` uma vez no start; activeConversationId mostra a conversa da sessão ativa, mesmo se seleção futura mudar.
- Sem seleção, fluxo de start cria nova conversa; com seleção, reutiliza conversationId e cria nova sessão Realtime.

### Concorrência e ciclo de vida

`VoiceWebRTCService` incrementa `sessionEpoch` a cada start/stop, verifica epoch depois de awaits e em callbacks, limpa timers/mapas/deferred, desinscreve eventos e fecha DataChannel/PeerConnection/áudio. Se `getUserMedia` retornar depois de cancelamento, tracks daquele stream são paradas. Specs atuais incluem cancelar sessão A e iniciar B, operação SDP atrasada e callback do canal antigo.

Essa proteção é posterior à criação original WebRTC. Commit `0d97721` combina retomada com testes extensos de corrida; `8510b9c` fortalece especificamente stream de microfone obsoleto. Teste de unidade simulado não prova comportamento de todos os browsers/dispositivos.

## APIs e limites de contrato

Ver a tabela completa de métodos, caminhos e validações na [spec](spec.md#contratos-e-integrações). Todas as APIs de conversa/memória exigem JWT e usam owner do principal. Página default 0/tamanho 20, máximo 100. Não há API de update de conversa encontrada; memória tem PUT. A exclusão conversa depende das FKs V3 para cascade/SET NULL.

## Componentes e arquivos

| Área/arquivo | Responsabilidade observada | Evolução |
|---|---|---|
| [`V3__create_conversation_and_memory_tables.sql`](../../../backend/src/main/resources/db/migration/V3__create_conversation_and_memory_tables.sql) | Tabelas, checks, FKs e índices. | `95e72ea`. |
| [`ConversationRepository.java`](../../../backend/src/main/java/com/jarvis/ai/conversation/repository/ConversationRepository.java), [`ConversationMessageRepository.java`](../../../backend/src/main/java/com/jarvis/ai/conversation/repository/ConversationMessageRepository.java), [`LongTermMemoryRepository.java`](../../../backend/src/main/java/com/jarvis/ai/memory/repository/LongTermMemoryRepository.java) | SQL JDBC com owner filtering, ordenação e idempotência. | `95e72ea`, refinamentos posteriores. |
| [`ConversationController.java`](../../../backend/src/main/java/com/jarvis/ai/conversation/controller/ConversationController.java), [`ConversationService.java`](../../../backend/src/main/java/com/jarvis/ai/conversation/service/ConversationService.java) | API e regras de conversas/mensagens. | `39f08dc`, evoluções em `d442d81`/`cbf21b6`. |
| [`MemoryController.java`](../../../backend/src/main/java/com/jarvis/ai/memory/controller/MemoryController.java), [`MemoryService.java`](../../../backend/src/main/java/com/jarvis/ai/memory/service/MemoryService.java) | CRUD de memória manual. | `43df923`. |
| [`VoiceTurnPreparationService.java`](../../../backend/src/main/java/com/jarvis/ai/conversation/service/VoiceTurnPreparationService.java), [`VoiceContextSelectionService.java`](../../../backend/src/main/java/com/jarvis/ai/conversation/service/VoiceContextSelectionService.java) | Persiste user turn e monta contexto/budget. | `d442d81`. |
| [`conversation-history.component.ts`](../../../frontend/src/app/conversations/conversation-history.component.ts), [`conversation-selection.service.ts`](../../../frontend/src/app/conversations/conversation-selection.service.ts) | UI lista/messages e recuperação/seleção local validada. | `cbf21b6` / `0d97721`. |
| [`voice-webrtc.service.ts`](../../../frontend/src/app/voice/voice-webrtc.service.ts), [`voice-events.service.ts`](../../../frontend/src/app/voice/voice-events.service.ts) | Eventos/contexto/persistência e isolamento de sessão. | Evoluções `725e17f`, `1c5f1f5`, `0d97721`, `8510b9c`. |

## Banco de dados e migrations

- Alteração: V3 acrescentada depois de V1 schema e V2 auth; arquivo de migration atual não foi alterado nos commits observados após criação.
- Tabelas/campos/checks/índices: conforme a migration e modelo descritos na spec. PostgreSQL 17 é usado no Testcontainers.
- Exclusão: `users→conversations/memories` cascade; `conversations→messages` cascade; `conversations→memory.source_conversation_id` SET NULL apenas nesse campo. `ConversationService.delete` é operação SQL única; integridade relacional é garantida pelo banco.
- Rollback: não foi encontrado plano operacional; não editar migrations aplicadas.

## Segurança, compatibilidade e operação

- `userId` nunca vem do request body; controllers usam `Jwt.getSubject()`. Consultas e writes incluem owner; foreign/missing IDs retornam not found.
- `CreateMemoryRequest` e `UpdateMemoryRequest` limitam category/content e campos mutáveis. `PrepareVoiceTurnRequest` rejeita propriedades desconhecidas.
- Realtime assistant transcript recebe texto/chave externa do browser; backend define role/source e owner, mas não pode atestar que texto é output autêntico ou resposta concluída.
- Conteúdo de mensagens/memórias é armazenado em texto sem cifra de aplicação observada; políticas de retenção/backups não são documentadas aqui.
- O schema permite combinações de `source_type` e `source_conversation_id` sem consistência semântica; a API manual atual evita esse estado para novas memórias `USER_PROVIDED`, mas outros writers não são protegidos por check constraint.
- CORS pode não permitir PUT/DELETE cross-origin conforme ADR-002; proxy/same-origin é orientação atual. Isso limita implantação cross-origin de DELETE conversation/PUT/DELETE memory.

## Estratégia de testes observada

| Requisito | Teste/local | Evidência esperada (não execução) |
|---|---|---|
| Schema, owner FK, checks, cascade, source unlink e repository queries | `ConversationMemoryRepositoryIntegrationTest` (PostgreSQL 17 Testcontainers) | Tabelas/índices e constraints. |
| API de conversas/paginação/owner/delete | `ConversationControllerIntegrationTest` | JWT owner, foreign ID 404, cascade/unlink. |
| Messages/assistant idempotency/timeline/validation | `ConversationMessageControllerIntegrationTest` | DB dedupe e páginas cronológicas. |
| Memória CRUD, filtragem, update, isolation | `MemoryControllerIntegrationTest` | Provenance controlada e outro owner bloqueado. |
| Voice turn, context budget, idempotency, rollback/failure | `VoiceTurnControllerIntegrationTest` | Persist-before-response, somente contexto próprio e limites. |
| Histórico/restauração/paginação/stale HTTP | `conversation-history.component.spec.ts`, `home.component.spec.ts` | UI e seleção após lista autenticada. |
| Resposta final/contexto/eventos | `voice-conversation.service.spec.ts`, `voice-events.service.spec.ts`, `voice-webrtc.service.spec.ts` | Retry, correlação e gating de completed. |
| Concorrência/microfone | `voice-webrtc.service.spec.ts` | `sessionEpoch`, streams e SDP tardios. |

## Riscos e questões abertas

- Aprovação e cronologia formal de cada subtask não comprovadas além dos commits/solicitações versionados.
- Testes existentes não têm resultado histórico encontrado; Testcontainers requer Docker e um teste da repository suite é desabilitado sem Docker.
- Não existe teste/provider/browser real comprovado; mocks Angular não representam permissões/dispositivos/rede ICE.
- Extração automática, search semântico, atualização de status de conversa e last-used de memória não existem no caminho de aplicação observado.
- API assistant transcript confia no cliente autenticado para reportar texto e evento; role/source fixos e idempotência limitam metadados/deduplicação, mas não provam origem.

## Decisões técnicas

- ADR específica de persistência/conversa/memória não localizada; ADR-001 é monólito modular e ADR-002 é CORS. Não inferir aprovação de alternativas só pelo código.
- Decisões observadas: JDBC explícito, PostgreSQL/Flyway, owner composto em FKs, idempotência no banco, context budget simples e WebRTC direto.
- Nenhuma mudança de arquitetura ou implementação é proposta nesta documentação retrospectiva.

## Aprovação

- Plano aprovado por: Não comprovado.
- Data: Não comprovada.
- Condições: plano reconstruído; riscos e lacunas permanecem registrados.
- Autorização da próxima fase (Tasks): Não aplicável; Tasks retrospectivas não autorizam trabalho adicional.
