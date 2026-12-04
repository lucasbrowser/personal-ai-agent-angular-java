# TASKS-T-04 — Conversas e memória

## Referências e estado geral

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- Status: Reconstrução retrospectiva pelos commits `95e72ea` a `8510b9c` e pelo estado atual.
- Aprovação para implementação: Não comprovada. Tarefas e IDs abaixo não equivalem a autorização histórica.

> Os agrupamentos acompanham os nomes de subdivisão fornecidos para investigação e os commits reais. Não foi comprovado que cada ID fosse uma tarefa formal independente. “Parcialmente comprovada” significa que há evidência de implementação/testes, mas não prova de validação executada.

## Tarefas

| ID/grupo | Descrição e resultado | Arquivos/testes/commit | Critério verificável | Situação | Classificação histórica |
|---|---|---|---|---|---|
| T-04.1.1 | Criar schema PostgreSQL para conversas, mensagens e memórias com constraints, FKs e índices. | `V3__create_conversation_and_memory_tables.sql`; `ConversationMemoryRepositoryIntegrationTest.appliesAllMigrationsAndCreatesExpectedTablesAndIndexes`; `95e72ea`. | V1–V3 criam tabelas e índices esperados; role/source/status/confidence e ownership respeitados. | Parcialmente comprovada | Persistência inicial comprovada pelo commit e teste existente; execução não comprovada. |
| T-04.1.2 | Criar domínio e repositórios JDBC de conversa/mensagem/memória. | records/enums e `ConversationRepository`, `ConversationMessageRepository`, `LongTermMemoryRepository`; `95e72ea`. | Queries owner-scoped, timeline/página, dedupe e operações de memória. | Parcialmente comprovada | Implementação inicial comprovada; teste repository existente, resultado não comprovado. |
| T-04.2.1 | Criar APIs de conversa e mensagens com owner do JWT, paginação e exclusão. | `ConversationController`, `ConversationService`; `ConversationControllerIntegrationTest`, `ConversationMessageControllerIntegrationTest`; `39f08dc`. | Criar/listar/obter conversa, obter/criar mensagem e excluir; foreign owner não vaza dados. | Parcialmente comprovada | API posterior à camada de persistência; código/testes presentes, execução não comprovada. |
| T-04.2.1-idem | Aplicar idempotência de mensagens por conversa/source/external event. | V3 índice único parcial e SQL `ON CONFLICT`; service busca linha original; `95e72ea` e refinamentos em `39f08dc`/`cbf21b6`. | Retry não insere cópia e não avança timestamps da conversa. | Parcialmente comprovada | Banco e testes de API/repositório dão evidência; execução não comprovada. Chave ausente em POST genérico não deduplica. |
| T-04.2.2 | Criar CRUD de memórias com status, filtros e propriedade. | `MemoryController`, `MemoryService`, DTOs/repository; `MemoryControllerIntegrationTest`; `43df923`. | Criar/listar/filtrar/ler/atualizar campos permitidos/excluir memória própria. | Parcialmente comprovada | Implementação posterior comprovada; testes existentes; execução não comprovada. |
| T-04.2.2-auto | Extrair memórias automaticamente das conversas. | Nenhum serviço/job/endpoint de extração identificado; enum contém `CONVERSATION_EXTRACTED`. | Uma extração concreta precisa criar memória com origem, confiança e source conversation. | Não comprovada | Enum e constraint permitem proveniência futura, mas não provam implementação. API de criação observada grava `USER_PROVIDED`. |
| T-04.4.1 | Persistir turno de voz do usuário e preparar contexto limitado. | `VoiceTurnPreparationService`, `VoiceContextSelectionService`, `PrepareVoiceTurnRequest`, `VoiceTurnControllerIntegrationTest`; `d442d81`. | Persistir antes da resposta; retornar transação idempotente, mensagens recentes cronológicas, memórias ativas do owner e budget. | Parcialmente comprovada | Evolução posterior de voz/contexto; teste existente, execução não comprovada. |
| T-04.4.1-order | Preservar a ordem dos itens de contexto e recuperar confirmação perdida sem duplicar inserção. | `VoiceWebRTCService`/`VoiceEventsService`; specs WebRTC; `725e17f`, `1c5f1f5`. | Context bootstrap confirmado em ordem antes de `response.create`; eventos tardios não reordenam conteúdo. | Parcialmente comprovada | Evolução posterior; tests descrevem casos, execução não comprovada. |
| T-04.4.2.3 | Persistir transcrição final do assistente com role/source do backend e idempotência. | `AssistantTranscriptRequest`, rota assistant-transcripts, `ConversationService.addVoiceAssistantTranscript`; `ConversationMessageControllerIntegrationTest.persistsAssistantTranscriptWithBackendMetadataAndDeduplicatesRetries`; `cbf21b6`. | Role/source fixos no servidor, chave externa estável e retry recupera a linha original. | Parcialmente comprovada | Evolução posterior comprovada no commit/código/testes; backend não consegue atestar que browser só envia response `completed`; execução não comprovada. |
| T-04.4.3.1 | Apresentar histórico recuperável e mensagens paginadas na Home. | `conversation-history.component.ts`, `VoiceConversationService`, `home.component.ts`; `conversation-history.component.spec.ts`; `cbf21b6`. | Lista/mensagens com loading/vazio/erro, paginação, seleção autenticada e timeline. | Parcialmente comprovada | Evolução posterior; teste UI presente, execução não comprovada. |
| T-04.4.3.1-F5 | Restaurar ID selecionado depois de F5, verificando ID na lista autenticada. | `ConversationSelectionService`, history component/home; specs de restauração; `cbf21b6`. | ID local não sensível é validado na lista; ID inválido/foreign limpa seleção; chamadas tardias não sobrescrevem escolha nova. | Parcialmente comprovada | Evolução posterior; não guardar credenciais no storage. Testes presentes, execução não comprovada. |
| T-04.4.3.2.1 | Retomar conversa existente em sessão Realtime nova. | `VoiceSessionController/Service`, seleção, voice assistant/WebRTC; teste retomada; `0d97721`. | Session request recebe ID selecionado, backend valida owner, sessão não cria outra conversa. | Parcialmente comprovada | Evolução posterior; não foi comprovada execução manual real OpenAI. |
| T-04.4.3.2.2 | Fixar conversation ID e consistência de sessão sob concorrência/cancelamento. | `VoiceWebRTCService` (`sessionEpoch`), seleção/assistant; specs de tentativa concorrente; mudanças de código em `0d97721`. | ID capturado no início; sessão antiga não altera sessão nova nem associação ativa. | Parcialmente comprovada | Evolução posterior comprovada no código e specs; prompt identifica trabalho, mas não substitui evidência de execução. |
| T-04.4.3.2.3 | Testar corridas de `start/stop`, operações assíncronas e callbacks obsoletos. | `voice-webrtc.service.spec.ts`; testes introduzidos/ampliados em `0d97721`. | Cancelar e iniciar outra sessão não deixa recursos/eventos antigos assumirem estado. | Parcialmente comprovada | Evolução de testes; testes existem, execução não comprovada. |
| T-04.4.3.2.4 | Regressão de stream de microfone que retorna depois de cancelamento. | `voice-webrtc.service.spec.ts`, casos de microphone A/B; `8510b9c`. | Stream retornado para tentativa obsoleta é parado e não interrompe tentativa B. | Parcialmente comprovada | Evolução posterior de teste; não foi encontrado registro/issue A/B ou execução da suíte. |
| T-04.validation-live | Validar integralmente PostgreSQL, API, Angular e voz em browser/OpenAI real. | Sem log de CI, relatório Surefire/Vitest ou roteiro manual executado encontrado. | Execução comprovada com resultados, versão/ambiente, casos ignorados e teste manual. | Não comprovada | Código e nomes de testes não demonstram execução; nesta tarefa documental não foram executados testes/builds. |

## Ordem e observações

Cronologia sustentada pelos commits: persistência V3 (`95e72ea`) → APIs de conversa (`39f08dc`) → API de memória (`43df923`) → preparação/contexto de voz (`d442d81`) → coordenação contexto/Realtime (`725e17f`) → correção de ordem (`1c5f1f5`) → transcript de assistente e UI de histórico (`cbf21b6`) → retomada/concorrência (`0d97721`) → reforço dos testes de microfone (`8510b9c`).

Os commits determinam marcos de alteração, não necessariamente a ordem exata de trabalho em uma mesma subdivisão, aceite de produto ou execução bem-sucedida dos testes. Os nomes T-04.* foram usados como grupos de rastreabilidade, não como afirmação de processo SDD formal.

## Aprovação

- Tarefas aprovadas por: Não comprovado historicamente.
- Data: Não comprovada.
- Escopo autorizado: Nenhuma execução futura é autorizada por esta reconstrução.
- Restrições: não misturar mudanças de prompts com implementação; não atribuir execução aos testes; manter extração automática como não comprovada.
