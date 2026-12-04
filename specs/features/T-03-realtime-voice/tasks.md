# TASKS-T-03 — Voz em tempo real

## Referências e estado geral

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- Status: Reconstruído retrospectivamente a partir do commit inicial e evoluções rastreáveis.
- Aprovação para implementação: Não comprovada historicamente; esta reconstrução não autoriza implementação nem T-04.

> IDs abaixo organizam o escopo reconstruído; não foram recuperados de uma lista original. Situação indica força da evidência disponível, não aprovação histórica.

## Tarefas

| ID | Descrição e resultado | Dependências | Arquivos/módulos | Critério verificável | Testes exigidos / existentes | Estado | Evidências/classificação histórica |
|---|---|---|---|---|---|---|---|
| T-03.1 | Expor endpoint backend autenticado para solicitar sessão efêmera. | Auth T-02 | `VoiceSessionController`, `VoiceSessionService` | Principal JWT fornece identidade; sucesso sem cache; cliente inicial não envia body. | `AuthFlowIntegrationTest` inclui autenticação e rate limit; sem execução histórica comprovada. | Parcialmente comprovada | Controller/service adicionados em `9b3d26d`; a existência do teste/código não comprova execução. Implementação inicial. |
| T-03.2 | Criar cliente HTTP para OpenAI Realtime client secrets com payload de sessão. | T-03.1 | `OpenAIRealtimeClient`, `OpenAIRealtimeClientConfig`, `OpenAIRealtimeProperties` | POST ao endpoint Realtime com API key apenas no backend e validar campos obrigatórios da resposta. | `OpenAIRealtimeClientTest`, `OpenAIRealtimePropertiesTest`; execução não comprovada. | Parcialmente comprovada | Cliente/config/testes adicionados em `9b3d26d`; errors/diagnostics ampliados em `e844762`. Inicial + evolução posterior. |
| T-03.3 | Configurar validade e devolver client secret efêmero ao browser. | T-03.2 | `RealtimeClientSecret`, `VoiceSessionController`, `VoiceSessionService` Angular | TTL dentro dos limites; resposta Angular rejeita segredo ausente/malformado/expirado. | Teste de properties e `voice-session.service.spec.ts`; execução não comprovada. | Parcialmente comprovada | DTO/API e validação presentes no código; modelo/TTL atuais configuráveis. Implementação inicial, com endurecimento posterior. |
| T-03.4 | Capturar microfone e reportar estados de permissão. | Sessão inicializável | `VoiceBrowserAdapter`, `VoiceWebRTCService`, `VoiceAssistantComponent` | `getUserMedia({audio:true})`; negar permissão informa erro sem prosseguir com SDP. | `voice-webrtc.service.spec.ts`, `voice-assistant.component.spec.ts`; mocks não provam navegador real. | Parcialmente comprovada | Primeiro fluxo de microfone está em `9b3d26d`; testes atuais ampliados mais tarde. Evoluções de cancelamento em `0d97721`/`8510b9c`. |
| T-03.5 | Configurar PeerConnection, adicionar audio tracks, canal de eventos e áudio remoto. | Microfone/credencial | `VoiceWebRTCService`, `VoiceBrowserAdapter` | Canal `oai-events`; media track ligada; áudio remoto reproduzido. | Specs WebRTC/componente existentes; sem validação manual histórica comprovada. | Parcialmente comprovada | Inicial em `9b3d26d`; código atual tem testes mocks e ciclo mais complexo de T-04. |
| T-03.6 | Negociar SDP com endpoint OpenAI Realtime pelo browser. | T-03.5 | `VoiceBrowserAdapter.requestAnswer`, `VoiceWebRTCService.start` | Oferta local enviada como `application/sdp` com credencial efêmera; resposta não vazia aplicada como remote description. | `voice-webrtc.service.spec.ts`; execução/live provider não comprovados. | Parcialmente comprovada | URL/headers/SDP comprovados no código inicial. Não há prova de chamada real histórica. |
| T-03.7 | Interpretar eventos de estado, transcrição e resposta falada. | Data Channel conectado | `VoiceEventsService`, `VoiceAssistantComponent` | Eventos suportados atualizam estados/transcrições; conteúdo exibido na UI. | `voice-events.service.spec.ts`, component spec. | Parcialmente comprovada | Parser/transcrição inicial em `9b3d26d`; correlação/status final foram ampliados depois. |
| T-03.8 | Encerrar sessão e liberar áudio/microfone/peer/channel. | Recursos criados | `VoiceWebRTCService.stop`, componente | Tracks param, callbacks removidos, peer/channel fechados e elemento de áudio removido. | WebRTC/component specs de limpeza; não comprovam teste de browser real. | Parcialmente comprovada | Limpeza básica já existia em `9b3d26d`; stale-operation protections são evolução posterior. |
| T-03.9 | Mapear falhas OpenAI, timeout, resposta inválida e sanitizar diagnóstico. | Cliente OpenAI | `OpenAIRealtimeException`, `VoiceExceptionHandler`, `OpenAIRealtimeClient` | Status HTTP tipado; resposta não inclui corpo bruto/credencial; logs sanitizados. | `OpenAIRealtimeClientTest`, `VoiceExceptionHandlerTest`; execução não comprovada. | Parcialmente comprovada | Tratamento inicial em `9b3d26d`; diagnostics/request ID/redaction ampliados em `e844762`. |
| T-03.10 | Cobrir rate limit por usuário e safety identifier. | Authenticated endpoint | `VoiceSessionRateLimiter`, `VoiceSessionService` | Bloquear acima da cota e usar identificador determinístico não contendo UUID em claro. | `VoiceSessionRateLimiterTest`, `VoiceSessionServiceTest`, fluxo integrado. | Parcialmente comprovada | Rate limiter em `9b3d26d`; formato permitido do safety identifier corrigido em `f767da9`. |
| T-03.11 | Persistir transcrições e coordenar resposta com conversa/contexto. | API de conversas | `VoiceConversationService`, `VoiceEventsService`, `VoiceWebRTCService`; backend conversation | Persistir transcrição final, injetar contexto e solicitar resposta só após preparação. | Specs conversation/events/WebRTC e integração backend. | Parcialmente comprovada | Evolução posterior: `d442d81`, `725e17f`, `1c5f1f5`; não pertence a T-03 inicial. |
| T-03.12 | Retomar conversa selecionada sem criar conversa duplicada e criar nova sessão Realtime. | Histórico/seleção | `ConversationSelectionService`, home, assistant, WebRTC; backend voice validation | Usar ID capturado no início e validar dono no backend; nova conexão mantém conversa. | Specs frontend de retomada e integração auth/conversation. | Parcialmente comprovada | Evolução posterior em `0d97721`; seleção/histórico em `cbf21b6`; fora da T-03 inicial. |
| T-03.13 | Isolar tentativas concorrentes e recursos obtidos após cancelamento. | Ciclo WebRTC cancelável | `VoiceWebRTCService`, browser adapter e specs | Tentativa velha não sobrescreve recursos/estado novo; tracks late são liberadas; stop idempotente. | Specs detalhadas em `voice-webrtc.service.spec.ts`; execução não comprovada. | Parcialmente comprovada | Evolução posterior em `0d97721`; testes stale microphone fortalecidos em `8510b9c`. |
| T-03.14 | Validar sessão Realtime real e experiência de voz em navegador. | Credenciais/provider/browser | Browser, API OpenAI, permissões e deploy HTTPS/localhost | Conexão real, áudio bidirecional, fala e recuperação após falha. | Roteiro manual e evidência de execução. | Não comprovada | Não há registro de execução manual ou resultado live provider nos artefatos/histórico consultados. |

## Ordem e observações

O fluxo inicial depende de autenticação T-02, emissão da credencial, permissão de microfone e negociação WebRTC. Itens T-03.11–T-03.13 registram evoluções comprovadas posteriores e não reescrevem o escopo original. Testes de voz adicionados em commits posteriores também não demonstram que a execução da suíte ocorreu.

## Aprovação

- Tarefas aprovadas por: Não comprovado.
- Data: Não comprovada.
- Escopo autorizado: Nenhuma implementação autorizada por esta reconstrução.
- Restrições: separar inicial de evoluções; não atribuir validação live sem registro; não iniciar T-04.
