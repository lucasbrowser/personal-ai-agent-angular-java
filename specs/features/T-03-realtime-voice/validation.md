# VALIDATION-T-03 — Voz em tempo real

## Referências e ambiente

- Spec/Plan/Tasks: [spec.md](spec.md), [plan.md](plan.md), [tasks.md](tasks.md).
- Revisão/commit avaliado: implementação inicial em `9b3d26d`, complemento `9e548de`, evoluções `e844762`, `f767da9`, `d442d81`, `725e17f`, `1c5f1f5`, `0d97721` e `8510b9c`; estado atual do workspace.
- Sistema operacional: não foi realizada validação de aplicação nesta documentação.
- Java/Maven/Node/npm/Docker e versões observadas: documentação do repositório informa Java 21, Spring Boot 4.1.2, Angular 22 e PostgreSQL 17. Nenhuma versão de runtime foi verificada por execução nesta tarefa.
- Diretórios de execução: nenhum comando de teste/build da aplicação foi executado.
- Limitações ambientais: não testado navegador, microfone, rede ou endpoint OpenAI real. `.env` não foi lido. Não foi encontrado log de CI ou resultado histórico de teste no material consultado.

## Critérios de aceitação e evidências

| ID | Critério | Evidência/arquivo/log | Execução histórica comprovada | Observações |
|---|---|---|---|---|
| AC-01 | Dado usuário autenticado, ao solicitar sessão, então backend chama o endpoint client secrets usando chave de servidor e retorna somente os campos de credencial/metadados necessários. | `VoiceSessionController`, `VoiceSessionService`, `OpenAIRealtimeClientTest` (payload/credencial) e cobertura de autorização em `AuthFlowIntegrationTest`. | Não comprovado | Código e testes existem; execução histórica não comprovada. O teste do client também verifica que a chave permanente não integra a resposta. |
| AC-02 | Dada credencial válida, ao iniciar voz, então o browser obtém microfone, estabelece peer/channel e aplica SDP answer. | `VoiceWebRTCService`, `VoiceBrowserAdapter` e `voice-webrtc.service.spec.ts`. | Não comprovado | Specs usam doubles/mocks; não comprovam browser, dispositivo ou provedor real. Execução histórica não comprovada. |
| AC-03 | Dado evento de transcrição, então texto/estado são disponibilizados à UI sem enviar áudio/SDP ao backend. | `VoiceEventsService`, componente de voz e respectivos testes. | Não comprovado | Código e testes simulados estão presentes; não há evidência de execução nem teste de rede real. |
| AC-04 | Dado stop/falha, então canal/peer/microfone/áudio são limpos. | `VoiceWebRTCService.stop()` e specs de limpeza. | Não comprovado | Limpeza está implementada e testada com doubles; comportamento de hardware real não foi validado. Execução não comprovada. |
| AC-05 | Dado evento atrasado após cancelamento, então não deve afetar sessão nova. | `sessionEpoch` e specs de concorrência em `voice-webrtc.service.spec.ts`, evolução posterior em `0d97721`/`8510b9c`. | Não comprovado | Cobertura pertence a evolução posterior e usa mocks; execução histórica não comprovada. |
| AC-06 | Dado resposta não concluída ou transcrição duplicada, então não persistir/exibir como final mais de uma vez. | `VoiceEventsService`, `VoiceConversationService` e specs de eventos/WebRTC; persistência posterior documentada em T-04. | Não comprovado | Requisito de evolução posterior; testes existem, mas execução não está comprovada. O backend não pode verificar criptograficamente `response.done`. |
| AC-07 | Dada a criação de sessão, então a resposta HTTP não deve ser armazenável em cache. | `VoiceSessionController` define `Cache-Control: no-store` e `Pragma: no-cache`. | Não comprovado | Critério suplementar; configuração está no código, mas não há evidência histórica de verificação HTTP. |
| AC-08 | Dado navegador e credenciais de ambiente válidas, ao executar conversa por voz com OpenAI Realtime real, então a conexão e o áudio bidirecional funcionam. | Nenhum registro de execução manual ou integração live foi encontrado. | Não comprovado | Critério suplementar; depende de navegador, microfone, rede e provedor real. Não foi executado nesta reconstrução. |

## Comandos executados

| Diretório | Comando exato | Resultado/exit code | Testes/contagem | Observações |
|---|---|---|---|---|
| Raiz | `git status --short` | Exit 0 | Não aplicável | Executado antes e após a documentação para registrar/preservar alterações. |
| Raiz | `git log --format='%h %ad %s' --date=short --all -- backend/src/main/java/com/jarvis/ai/voice frontend/src/app/voice` | Exit 0 | Não aplicável | Inspeção histórica read-only dos commits relacionados. |
| Raiz | `git show --stat --oneline 9b3d26d` e comandos equivalentes para `9e548de`, `725e17f`, `0d97721`, `8510b9c` | Exit 0 | Não aplicável | Diff estatístico para distinguir implementação inicial e evoluções. |
| Raiz | `git -c core.whitespace=cr-at-eol diff --check` | Exit 0, sem saída | Não aplicável | Verificou diffs rastreados; os arquivos novos foram verificados separadamente. |
| Raiz | Verificação estática dos quatro Markdown: links relativos, whitespace final e padrões de credenciais | Exit 0, nenhum link quebrado, whitespace final ou padrão detectado | Não aplicável | Validação documental; nenhum valor secreto exibido. |
| Backend/frontend | Testes ou builds | Não executados por restrição do prompt | Nenhuma | Não declarar aprovação. |

## Inventário dos testes encontrados

### Backend Java

- [`OpenAIRealtimeClientTest`](../../../backend/src/test/java/com/jarvis/ai/voice/client/OpenAIRealtimeClientTest.java): payload/headers/configuração do client secret, mapeamento de falhas HTTP, timeout, resposta inválida, safety identifier e sanitização de logs.
- [`OpenAIRealtimePropertiesTest`](../../../backend/src/test/java/com/jarvis/ai/voice/config/OpenAIRealtimePropertiesTest.java): valida ausência de chave, TTL fora de faixa e timeout não positivo.
- [`VoiceSessionRateLimiterTest`](../../../backend/src/test/java/com/jarvis/ai/voice/service/VoiceSessionRateLimiterTest.java): cota por usuário e independência de buckets.
- [`VoiceSessionServiceTest`](../../../backend/src/test/java/com/jarvis/ai/voice/service/VoiceSessionServiceTest.java): identificador de safety derivado de hash.
- [`VoiceExceptionHandlerTest`](../../../backend/src/test/java/com/jarvis/ai/voice/controller/VoiceExceptionHandlerTest.java): preservação de request ID e status no erro do provedor.
- [`AuthFlowIntegrationTest`](../../../backend/src/test/java/com/jarvis/ai/auth/controller/AuthFlowIntegrationTest.java): contém cobertura de autenticação/limite do endpoint de sessão; o arquivo atual inclui também testes de voz posteriores, não atribuídos automaticamente a T-03 inicial.

### Frontend Angular

- [`voice-session.service.spec.ts`](../../../frontend/src/app/voice/voice-session.service.spec.ts): POST autenticado, credencial ausente/malformada/expirada e erro de autenticação.
- [`voice-events.service.spec.ts`](../../../frontend/src/app/voice/voice-events.service.spec.ts): mapeamento de eventos, duplicatas, ordem/status de resposta e formatos inválidos; casos ampliados em evoluções posteriores.
- [`voice-webrtc.service.spec.ts`](../../../frontend/src/app/voice/voice-webrtc.service.spec.ts): microfone, montagem/negociação, persistência/contexto, cancelamento, stop e isolamento de tentativas; grande parte dos casos é posterior a T-03.
- [`voice-assistant.component.spec.ts`](../../../frontend/src/app/voice/voice-assistant.component.spec.ts): estados, erros, transcrição e interação com seleção/retomada; seleção é posterior.
- [`voice-conversation.service.spec.ts`](../../../frontend/src/app/voice/voice-conversation.service.spec.ts): persistência/contexto e retry/idempotência; evolução posterior, fora da T-03 inicial.

## Estratégia e limites da cobertura

- Backend usa mocks HTTP unitários para provar payload e mapeamento de falhas, e teste de fluxo autenticado para controle de sessão. Mocks não provam contrato atual da OpenAI, disponibilidade ou interoperabilidade real.
- Specs Angular usam `HttpTestingController`, peer/microphone/data channel simulados e timers/fake events. Não validam browser real, negociação ICE, permissões do sistema operacional, reprodução efetiva nem rede externa.
- Testes de concorrência e cancelamento cobrem uma evolução posterior: aquisição de mídia que retorna depois de stop, resultado de oferta/SDP tardio e callback de canal obsoleto. O histórico `0d97721`/`8510b9c` sustenta a classificação posterior.
- Não foi localizada validação manual gravada de áudio bidirecional, permissão, resposta falada ou retomada OpenAI durante T-03.
- Existência de métodos de teste nos arquivos não comprova que Maven, Angular/Vitest ou Testcontainers os executaram. Não há resultado histórico comprovado nos artefatos revisados.

## Separação histórica T-03 e evoluções

| Item | Commit/evidência | Classificação |
|---|---|---|
| Endpoint JWT, client secret, WebRTC, microfone, canal e transcrição inicial | `9b3d26d`; ajustes `9e548de` | Implementação inicial comprovada pelo diff/arquivos; execução não comprovada. |
| Diagnóstico do provedor e safety identifier válido | `e844762`, `f767da9` | Evolução posterior da integração de voz. |
| Conversas/mensagens/memórias persistidas | `95e72ea`, `39f08dc` | Evolução posterior, domínio de conversas. |
| Preparação de turno e contexto persistido | `d442d81` | Evolução posterior, não escopo T-03 inicial. |
| Correlação de turnos e resposta somente após contexto; `create_response:false` | `725e17f` | Evolução posterior. |
| Ordenação do contexto | `1c5f1f5` | Evolução posterior. |
| Histórico/seleção frontend | `cbf21b6` | Evolução posterior. |
| Retomada de conversa, nova sessão e captura do ID | `0d97721` | Evolução posterior. |
| Hardening de aquisição tardia do microfone | `8510b9c` | Evolução/testes posteriores. |
| Persistência final do assistente/idempotência e correlação detalhada | Código atual de conversation/events/WebRTC e testes relacionados; não atribuído ao primeiro commit T-03 | Evolução posterior comprovada no código; datas/execução dos testes não inferidas além dos commits identificados. |

## Revisão de segurança

- Autorização e isolamento: endpoint de sessão exige JWT; atualmente conversationId é validado por owner autenticado. No snapshot inicial, não havia conversationId associado à sessão.
- Validação e dados sensíveis: TTL/config e formato dos dados da sessão são validados; client secret é disponibilizado ao browser e deve ser considerado credencial utilizável durante sua validade.
- Logs/segredos: configuração e DTO mascaram `toString`; cliente atual sanitiza conteúdo de erro. Nenhuma chave/token foi incluído nesta documentação; `.env` não foi aberto.
- Integrações e falhas: o backend chama OpenAI via `RestClient`; browser chama endpoint SDP. O browser/provider e a origem de eventos permanecem fora da confiança criptográfica do backend.
- Limitações: rate limiter é local em memória; adapter frontend não configura timeout próprio no `fetch` SDP; testes simulados não demonstram segurança de deployment, CSP, extensões ou chamadas reais.

## Git e diff

- `git status --short` antes: 22 arquivos rastreados modificados preexistentes no frontend e em prompts SDD/T-04; prompt SDD-02.3 não rastreado. Após a edição, essas entradas permaneceram e a única nova entrada de artefatos desta tarefa é `specs/features/T-03-realtime-voice/`.
- `git diff --stat`: 22 arquivos rastreados preexistentes, 2.297 inserções e 2.297 remoções; não inclui o prompt SDD-02.3 nem os quatro documentos novos não rastreados e esses números não são atribuídos à tarefa.
- `git -c core.whitespace=cr-at-eol diff --check`: exit 0, sem saída. Os arquivos novos foram verificados separadamente quanto a whitespace final, sem ocorrências.
- Alterações preexistentes preservadas: sim; somente a pasta `specs/features/T-03-realtime-voice/` é escopo desta etapa. Nenhum código, template, T-01, T-02, ADR ou documentação global foi alterado.

## Riscos e pendências

- Falhas não resolvidas: não há resultados históricos de execução de testes/build nem prova de fluxo manual real.
- Validações pendentes: teste manual em browser seguro com acesso autorizado ao provider; confirmar configurações efetivas do ambiente sem expor segredos.
- Limitações remanescentes: reconstrução não recupera intenção, aprovação, cronograma ou aceite original que não esteja no Git; eventos/texto de browser não comprovam origem criptográfica OpenAI.

## Conclusão e aprovação

- Estado: Parcial
- Conclusão sustentada pelas evidências acima: implementação inicial e evoluções são rastreáveis; execução histórica e validação manual não foram comprovadas. A documentação retrospectiva não substitui teste nem aprovação.
- Aprovado por: Não comprovado.
- Data: Não comprovada.
- Próxima fase autorizada: Nenhuma; não iniciar T-04 sem aprovação explícita posterior.
