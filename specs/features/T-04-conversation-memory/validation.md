# VALIDATION-T-04 — Conversas e memória

## Referências e ambiente

- Spec/Plan/Tasks: [spec.md](spec.md), [plan.md](plan.md), [tasks.md](tasks.md).
- Commits revisados: `95e72ea`, `39f08dc`, `43df923`, `d442d81`, `725e17f`, `1c5f1f5`, `cbf21b6`, `0d97721`, `8510b9c`.
- Ambiente de teste declarado nos arquivos: PostgreSQL `postgres:17-alpine` com Testcontainers. Não verifiquei versão local por execução.
- `.env`: não lido. Nenhum teste ou build de aplicação foi executado nesta atividade documental.
- Evidências históricas: commits comprovam alterações nos arquivos; não encontrei log de CI, relatório Surefire/Vitest ou registro de validação manual com resultado.

## Critérios e evidências

| ID | Critério | Evidência de código/teste | Execução histórica comprovada | Observações |
|---|---|---|---|---|
| AC-01 | Owner grava conversa/mensagem/memória; consultas de outro owner não retornam seus dados. | Repositórios, foreign keys e testes de isolamento de conversa, mensagem, memória e voice turn. | Não comprovado | Código e testes existem; execução histórica não comprovada. |
| AC-02 | Migrações V1–V3 são aplicadas a PostgreSQL 17 com constraints/indexes. | `ConversationMemoryRepositoryIntegrationTest.appliesAllMigrationsAndCreatesExpectedTablesAndIndexes`. | Não comprovado | Teste de integração existe; não há resultado histórico de Testcontainers. |
| AC-03 | Mensagens são retornadas cronologicamente e duplicatas com mesma chave não criam segunda linha nem avançam timestamp. | `ConversationMemoryRepositoryIntegrationTest.savesMessagesChronologicallyDeduplicatesEventsAndCascadesOnConversationDelete`, `ConversationMessageControllerIntegrationTest.isIdempotentAndDoesNotUpdateConversationForRepeatedExternalEvent`. | Não comprovado | Código e testes existem; execução histórica não comprovada. |
| AC-04 | CRUD memória conserva provenance/confidence ao atualizar campos editáveis e impede acesso de terceiro. | `MemoryControllerIntegrationTest` e `ConversationMemoryRepositoryIntegrationTest`. | Não comprovado | Testes cobrem atualização e isolamento; execução histórica não comprovada. |
| AC-05 | Voice turn persiste a entrada antes da resposta e devolve contexto owner-scoped dentro do limite. | `VoiceTurnControllerIntegrationTest` e specs Angular de contexto/WebRTC. | Não comprovado | Testes existem; execução histórica não comprovada. |
| AC-06 | Histórico é restaurado após F5 somente se ID estiver na lista autenticada; mensagens ordenadas e paginadas. | `conversation-history.component.spec.ts` e `home.component.spec.ts`. | Não comprovado | Specs existem; não há evidência histórica de execução nem validação manual de browser. |
| AC-07 | Evento assistant só é exibido após resposta `completed` e confirmação backend; chave estável retenta sem duplicar. | Specs `voice-events.service`, `voice-conversation.service`, `voice-webrtc.service` e teste integrado do endpoint de transcript do assistente. | Não comprovado | O cliente verifica status e confirmação; o backend não pode atestar a origem/status real reportados pelo browser. Execução não comprovada. |
| AC-08 | Cancelamento de sessão e stream tardio não contaminam sessão nova e liberam tracks. | Specs `voice-webrtc.service.spec.ts` de retomada, sessão A/B, cancelamento e callbacks tardios. | Não comprovado | Cobertura usa mocks/fakes; não há execução histórica comprovada nem teste de browser real. |

## Inventário de testes encontrados

### Persistência/repositórios

[`ConversationMemoryRepositoryIntegrationTest.java`](../../../backend/src/test/java/com/jarvis/ai/conversation/repository/ConversationMemoryRepositoryIntegrationTest.java), usando `PostgreSQLContainer<>("postgres:17-alpine")` e `@Testcontainers(disabledWithoutDocker = true)`:

- `appliesAllMigrationsAndCreatesExpectedTablesAndIndexes`
- `savesAndFindsConversationsScopedToTheirOwner`
- `savesMessagesChronologicallyDeduplicatesEventsAndCascadesOnConversationDelete`
- `createsFiltersUpdatesAndPhysicallyDeletesMemoriesWithOwnerIsolation`
- `postgresConstraintsRejectInvalidStatesRolesSourcesAndCrossOwnerMemoryOrigins`

A anotação permite pular a classe quando Docker não está disponível. Não executei a classe nesta tarefa.

Os testes de integração HTTP de conversa, turnos e memória iniciam diretamente containers PostgreSQL 17 na inicialização estática; exigem Docker e não têm o mesmo `disabledWithoutDocker` encontrado na classe repository.

### APIs e segurança

- [`ConversationControllerIntegrationTest.java`](../../../backend/src/test/java/com/jarvis/ai/conversation/controller/ConversationControllerIntegrationTest.java): `createsConversationWithAuthenticatedOwnerAndOptionalTitle`, `listsOnlyOwnedConversationsAndPagesDeterministically`, `hidesForeignAndMissingConversationsAndRequiresAuthentication`, `deletionCascadesMessagesAndUnlinksButKeepsMemory`.
- [`ConversationMessageControllerIntegrationTest.java`](../../../backend/src/test/java/com/jarvis/ai/conversation/controller/ConversationMessageControllerIntegrationTest.java): `persistsAssistantTranscriptWithBackendMetadataAndDeduplicatesRetries`, `assistantTranscriptRequiresOwnedConversationAndRejectsInvalidRequest`, `persistsUserAndAssistantMessagesAndReturnsChronologicalPages`, `isIdempotentAndDoesNotUpdateConversationForRepeatedExternalEvent`, `rejectsInvalidContentRoleSourceSizeAndRoleSourcePair`, `returnsNotFoundForMissingOrForeignConversationAndRequiresAuthentication`.
- [`VoiceTurnControllerIntegrationTest.java`](../../../backend/src/test/java/com/jarvis/ai/conversation/controller/VoiceTurnControllerIntegrationTest.java): `persistsUserTurnAndReturnsOnlyBoundedRecentHistoryAndActiveOwnerMemories`, `repeatedEventReturnsOriginalMessageWithoutUpdatingConversationTimestamps`, `rejectsInvalidContentAndUnrecognizedAuthorityFields`, `requiresAuthenticationAndHidesMissingOrForeignConversations`, `persistenceFailureDoesNotReturnReadyTurnOrLeavePartialMessage`.
- [`MemoryControllerIntegrationTest.java`](../../../backend/src/test/java/com/jarvis/ai/memory/controller/MemoryControllerIntegrationTest.java): `createsManualMemoryWithAuthenticatedOwnerAndServerControlledProvenance`, `rejectsInvalidCreationFieldsAndContentAboveApiLimit`, `listsOnlyOwnedMemoriesWithStablePaginationAndUsefulFilters`, `readsOnlyOwnedMemoryAndHidesForeignOrMissingIds`, `updatesOnlyEditableFieldsAndPreservesProvenanceConfidenceAndDates`, `rejectsInvalidUpdatesAndReturnsNotFoundForForeignMemory`, `deletesOnlyOwnedMemoryAndLeavesOtherUsersDataUntouched`.

### Angular, contexto e WebRTC

- [`conversation-history.component.spec.ts`](../../../frontend/src/app/conversations/conversation-history.component.spec.ts): primeira página/renderização, seleção e mensagens, restauração após reconstrução, seleção além da primeira página, escolha manual vs resposta tardia, validação da seleção, retry de lista, resposta atrasada, vazio e conversa indisponível.
- [`home.component.spec.ts`](../../../frontend/src/app/home.component.spec.ts): Home não cria conversa nem solicita microfone; seleção restaurada/recente chega ao voice component; bloqueio até validação.
- [`voice-conversation.service.spec.ts`](../../../frontend/src/app/voice/voice-conversation.service.spec.ts): criação, listagem/paginação, voice-turn retry com chave constante, erros e retry estável de assistant transcript.
- [`voice-events.service.spec.ts`](../../../frontend/src/app/voice/voice-events.service.spec.ts): eventos de turno/contexto/status, deduplicação, fora de ordem, cancelado/incompleto e protocolos inválidos.
- [`voice-webrtc.service.spec.ts`](../../../frontend/src/app/voice/voice-webrtc.service.spec.ts): persistência antes de `response.create`, bootstrap e budget, recovery de ack, falhas, respostas consecutivas, conversation capture, `sessionEpoch`, stop, permission/stream/SDP tardios e callback antigo.
- Os testes Angular usam mocks/fakes de HttpClient, `getUserMedia`, RTCPeerConnection, SDP, Data Channel e timers. Eles não comprovam suporte de browser/dispositivo, permission prompt real, ICE, áudio reproduzido ou provider externo.

## Distinção entre presença e execução

1. **Existente no código:** os testes acima estão nos arquivos do repositório.
2. **Executado com resultado histórico registrado:** nenhum resultado/relatório foi localizado.
3. **Execução histórica não comprovada:** todos os testes listados; commits atestam conteúdo do código, não passagem do runner.
4. **Validação atual não executada:** Maven, Angular/Vitest, build e Testcontainers não foram iniciados conforme restrição do prompt.
5. **Validação não comprovada:** teste end-to-end real com OpenAI, reprodução original A/B da issue de microfone e execução manual de recuperação após F5.

## Concorrência e regressão do microfone

- Implementação atual mantém `sessionEpoch`, faz guard após awaits e callbacks, para stream que chega após cancelamento e fecha peer/channel/audio/tracks/timers ao parar.
- Specs atuais verificam `stop` durante permissão, stream da sessão A retornando durante B, `createOffer`/`setLocalDescription`/`setRemoteDescription` atrasados e evento de canal da sessão antiga.
- `0d97721` contém evolução de retomada e testes de concorrência; `8510b9c` reforça testes de aquisição tardia de microfone. Não localizei log de execução A/B nem evidência browser real da issue.
- Assim, o código e os testes modelam as proteções, mas não demonstram por si só que a regressão ocorreu/foi corrigida em todos os ambientes.

## Lacunas e limitações

- Ausência de registro histórico de execução de testes/build; nenhuma aprovação pode ser inferida.
- Sem teste real de provider/browser ou permissão física. Mocks não exercitam rede OpenAI, ICE, codecs ou hardware.
- Enum `CONVERSATION_EXTRACTED` não está ligado a serviço de extração; API atual cria memória `USER_PROVIDED`.
- Não há inscrição/teste identificado que prove atualização do painel de histórico aberto quando a sessão de voz persiste mensagens; o componente de voz mantém transcrição separada. A experiência exata é uma lacuna não comprovada.
- `last_used_at` existe no schema e domínio, mas o seletor de contexto não o atualiza.
- `COMPLETED` existe como status/check sem transição de aplicação encontrada; não há update de conversa/título observado.
- V3 não exige correspondência entre `source_type=CONVERSATION_EXTRACTED` e `source_conversation_id` não nulo; a API manual evita o estado para novas memórias, mas a constraint não protege outros writers.
- Backend define role/source da resposta de assistente, mas não recebe prova confiável do status `response.done` ou origem OpenAI.
- Idempotência de mensagem genérica depende de `externalEventId` não nulo; para voz a chave é obrigatória.
- ADR-002 permite GET/POST/OPTIONS enquanto APIs incluem PUT e DELETE; cross-origin pode ser bloqueado no preflight sem proxy/same-origin. Não há teste específico de preflight localizado.
- Budget de contexto conta caracteres, não tokens; conteúdo é dado pessoal em texto e nenhuma cifra por campo/expurgo foi identificado nesta revisão.

## Comandos executados

| Diretório | Comando exato | Resultado/exit code | Testes/contagem | Observações |
|---|---|---|---|---|
| Raiz | `git status --short` | Exit 0 antes/depois da edição | Não aplicável | Alterações anteriores foram preservadas. |
| Raiz | `git log --format='%h %ad %s' --date=short --all -- backend/src/main/java/com/jarvis/ai/conversation backend/src/main/java/com/jarvis/ai/memory backend/src/main/resources/db/migration frontend/src/app/conversations frontend/src/app/voice` | Exit 0 | Não aplicável | Inspeção de histórico somente leitura. |
| Raiz | `git -c core.whitespace=cr-at-eol diff --check` | Exit 0, sem saída | Não aplicável | Arquivos novos untracked foram verificados separadamente. |
| Raiz | Verificação estática de links relativos, caminhos, whitespace final e padrões de credencial nos quatro Markdown | Exit 0; zero erros | Não aplicável | Nenhum link quebrado, whitespace final ou padrão de credencial encontrado. |
| `backend/`, `frontend/` | Testes e builds | Não executados por instrução explícita | Nenhum | Não declarar como aprovados. |

## Git e diff

- Estado antes da edição: 23 arquivos rastreados modificados no frontend e em prompts SDD/T-04; prompt SDD-02.4 não rastreado. Nenhuma pasta `specs/features/T-04-conversation-memory/` existia.
- Estado após edição: as alterações anteriores permanecem; o único novo diretório de artefatos desta tarefa é `specs/features/T-04-conversation-memory/`.
- `git diff --stat`: 23 arquivos rastreados preexistentes, 2.641 inserções e 2.641 remoções; não inclui o prompt SDD-02.4 nem os quatro Markdown novos untracked e os números não são atribuídos a esta tarefa.
- `git -c core.whitespace=cr-at-eol diff --check`: exit 0, sem saída. Whitespace final nos quatro arquivos novos foi verificado separadamente e não foi encontrado.
- Nenhum código Java/Angular, migration, configuração, Compose, template, ADR, documentação global ou T-01/T-02/T-03 foi editado.

## Conclusão e aprovação

- Estado: Parcial
- Conclusão sustentada: implementação e testes estão rastreáveis no código/commits; resultados de execução e validação manual não foram comprovados.
- Aprovado por: Não comprovado.
- Data: Não comprovada.
- Próxima fase autorizada: Nenhuma; aguardar aprovação explícita.
