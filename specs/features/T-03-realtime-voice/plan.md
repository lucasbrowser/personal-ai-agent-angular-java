# PLAN-T-03 — Voz em tempo real

## Referência e status

- Especificação relacionada: [spec.md](spec.md)
- Status: Reconstrução retrospectiva; plano original/aprovação não localizados.
- Revisão/data: commits `9b3d26d`, `9e548de` e evoluções posteriores; não representa data do plano original.

> O texto descreve a arquitetura observada, não um plano técnico comprovadamente aprovado antes da implementação.

## Diagnóstico do código existente

- Fluxo inicial: frontend chama `POST /api/v1/voice/sessions`; backend autenticado solicita client secret à OpenAI. Angular obtém mídia, cria PeerConnection/Data Channel, negocia SDP direto com OpenAI e consome eventos.
- Contrato inicial: POST sem corpo e sem `conversationId`, conforme `9b3d26d`. Contrato atual: POST autenticado com UUID `conversationId`, validado pelo serviço contra o dono da conversa.
- Arquivos relevantes: [`VoiceSessionController`](../../../backend/src/main/java/com/jarvis/ai/voice/controller/VoiceSessionController.java), [`VoiceSessionService`](../../../backend/src/main/java/com/jarvis/ai/voice/service/VoiceSessionService.java), [`OpenAIRealtimeClient`](../../../backend/src/main/java/com/jarvis/ai/voice/client/OpenAIRealtimeClient.java), [`OpenAIRealtimeProperties`](../../../backend/src/main/java/com/jarvis/ai/voice/config/OpenAIRealtimeProperties.java), [`VoiceWebRTCService`](../../../frontend/src/app/voice/voice-webrtc.service.ts), [`VoiceBrowserAdapter`](../../../frontend/src/app/voice/voice-browser.adapter.ts), [`VoiceSessionService Angular`](../../../frontend/src/app/voice/voice-session.service.ts), [`VoiceEventsService`](../../../frontend/src/app/voice/voice-events.service.ts), [`VoiceConversationService`](../../../frontend/src/app/voice/voice-conversation.service.ts).
- Padrões preservados: controller/service/client no backend, configuração validada por properties, Angular standalone/DI, WebRTC browser→OpenAI, REST somente para sessão/contexto/transcrição.
- Evidências e lacunas: `9b3d26d` iniciou integração; `9e548de` completou alterações iniciais. Commits de conversa/voz em novembro e retomada em dezembro alteram substancialmente o ciclo. Testes existem, mas execução histórica não foi comprovada.

## Arquitetura observada

### Componentes e responsabilidades

- `VoiceSessionController`: extrai UUID do principal JWT e responde sem cache. Atualmente recebe conversationId.
- `VoiceSessionService`: valida propriedade da conversa no estado atual, aplica limite local por usuário, deriva identificador pseudônimo de segurança e chama client.
- `OpenAIRealtimeClient`: faz POST de servidor para `/v1/realtime/client_secrets`, usando API key; configura a sessão e valida a resposta.
- `VoiceSessionRateLimiter`: limita sessões por minuto e por UUID em memória.
- `VoiceWebRTCService`: controla tentativa/session epoch, microfone, peer, canal, áudio, turno, contexto e ciclo stop. O estado atual contém lógica posterior à T-03.
- `VoiceBrowserAdapter`: browser APIs e `fetch` SDP direto à OpenAI.
- `VoiceEventsService`: interpreta mensagens do Data Channel, correla/transfere eventos tipados e mantém estado transitório limitado.
- `VoiceSessionService` Angular: obtém e valida a resposta de sessão; `VoiceAssistantComponent` projeta estado/erro/transcrição.
- `VoiceConversationService`: adicionado na evolução posterior para conversa, contexto e transcrições; não fazia parte da T-03 inicial.

### Fluxo WebRTC inicial

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Angular no browser
    participant B as Backend Jarvis
    participant O as OpenAI Realtime
    U->>F: Inicia voz e concede microfone
    F->>B: POST /api/v1/voice/sessions (JWT; inicialmente sem body)
    B->>O: POST /v1/realtime/client_secrets (API key do backend)
    O-->>B: Client secret efêmero + session/model/expiry
    B-->>F: Client secret + metadados (no-store)
    F->>F: getUserMedia, RTCPeerConnection, addTrack, Data Channel
    F->>O: POST /v1/realtime/calls (oferta SDP + credencial efêmera)
    O-->>F: SDP answer
    F->>O: Áudio WebRTC e eventos de controle pelo Data Channel
    O-->>F: Áudio remoto e eventos/transcrições
    U->>F: Encerra sessão
    F->>F: Fecha channel/peer, tracks e elemento de áudio
```

O diagrama descreve o transporte comprovado no código. Não implica que backend observe ou autentique criptograficamente áudio/eventos enviados pelo browser.

### Backend e OpenAI

O endpoint atual é `POST /api/v1/voice/sessions`, protegido pela configuração geral de JWT. A implementação inicial não exigia body; a versão atual valida `conversationId` com `ConversationRepository.findByIdAndUserId`. A identidade vem exclusivamente do JWT.

O cliente Java usa `RestClient` em `https://api.openai.com/v1/realtime`, configuração de timeouts de conexão/resposta e POST `/client_secrets`. A API key permanente vem de `OPENAI_API_KEY`; propriedades `toString()` mascaram a chave e `RealtimeClientSecret.toString()` mascara `value`. A resposta enviada ao browser contém credencial efêmera e metadados necessários; o client secret é segredo do lado cliente durante a sessão e deve permanecer somente em memória operacional.

Defaults atuais: modelo `gpt-realtime-2.1-mini`, voz `marin`, TTL 600 s (limites 10–7200), connect timeout 3 s, response timeout 10 s e cinco criações de sessão/minuto. Valores podem ser sobrescritos no ambiente; não são prova da configuração usada em execução histórica.

Parâmetros atuais do session payload: instruções em português brasileiro, saída `audio`, transcrição de entrada `gpt-live-transcribe` em `pt`, redução de ruído `near_field`, VAD `server_vad`, `interrupt_response:true`; `create_response:false` é evolução posterior para sincronizar contexto/persistência e não deve ser atribuída ao payload inicial.

### Frontend, áudio e eventos

Na tentativa, Angular solicita microfone (`getUserMedia({audio:true})`), obtém credencial via API Jarvis, cria `RTCPeerConnection`, adiciona audio tracks, cria Data Channel `oai-events`, cria/seta oferta local e envia SDP com `application/sdp` e bearer efêmero ao endpoint `/v1/realtime/calls`. A resposta SDP é aplicada como remote description. Áudio remoto é conectado a elemento `audio` com autoplay.

`VoiceEventsService` traduz eventos JSON do Data Channel em estado/transcrição. T-03 inicial acumulava deltas por item e exibia transcrição `.done`/transcription completed; isso era estado de UI em memória, não persistência. A evolução atual reconhece turnos, confirmações de contexto, status `response.done`, resposta final, persistência e idempotência.

### Ciclo de vida e falhas

A limpeza observável fecha Data Channel e peer, remove callbacks, para tracks e remove elemento de áudio. Isso existia na implementação inicial. A proteção contra operações assíncronas que completam depois de `stop()` foi reforçada na evolução posterior com `sessionEpoch`, checks após awaits e testes para microfone/SDP tardios. Portanto, não projetar essa proteção mais robusta para o snapshot inicial.

Backend classifica timeout/erro do provedor e responde códigos sem expor corpo bruto. O handler atual inclui erro de conversa, inválido e rate limit; diagnóstico com request ID e sanitização foi evolução posterior. O adapter browser não declara timeout próprio para fetch de SDP. Falhas de permissão e conexão são apresentadas pelo componente e encerram recursos.

## Componentes e arquivos

| Área/arquivo | Responsabilidade observada | Evidência/classificação |
|---|---|---|
| [`VoiceSessionController.java`](../../../backend/src/main/java/com/jarvis/ai/voice/controller/VoiceSessionController.java) | Endpoint JWT de emissão da sessão; no estado atual valida request com conversationId e retorna no-store. | Inicial sem body em `9b3d26d`; associação em `725e17f`. |
| [`VoiceSessionService.java`](../../../backend/src/main/java/com/jarvis/ai/voice/service/VoiceSessionService.java) | Rate limit, identificador de safety e delegação; hoje valida dono de conversa. | Serviço inicial em `9b3d26d`; validação de conversa posterior. |
| [`OpenAIRealtimeClient.java`](../../../backend/src/main/java/com/jarvis/ai/voice/client/OpenAIRealtimeClient.java) | Monta sessão provider, usa chave permanente, classifica timeout/erros e valida resposta. | Inicial em `9b3d26d`; diagnostics e safety identifier evoluíram em `e844762`/`f767da9`. |
| [`OpenAIRealtimeClientConfig.java`](../../../backend/src/main/java/com/jarvis/ai/voice/config/OpenAIRealtimeClientConfig.java), [`OpenAIRealtimeProperties.java`](../../../backend/src/main/java/com/jarvis/ai/voice/config/OpenAIRealtimeProperties.java) | Base URL, timeouts e validação de configuração. | Implementação inicial/configuração atual confirmadas. |
| [`VoiceWebRTCService.ts`](../../../frontend/src/app/voice/voice-webrtc.service.ts) | Ciclo WebRTC e estado de turno/conversa atual. | Inicial em `9b3d26d`; persistência, contexto e concorrência posteriores. |
| [`VoiceBrowserAdapter.ts`](../../../frontend/src/app/voice/voice-browser.adapter.ts) | Abstrai microfone, peer, audio element e SDP fetch para OpenAI. | Implementação inicial comprovada. |
| [`VoiceEventsService.ts`](../../../frontend/src/app/voice/voice-events.service.ts) | Parser de eventos e correlação de transcrição. | Inicial em `9b3d26d`; correlação de turnos/respostas posterior. |
| [`VoiceAssistantComponent.ts`](../../../frontend/src/app/voice/voice-assistant.component.ts) | UI de estado, erros, transcrição e start/stop. | Inicial em `9b3d26d`; seleção de conversa posterior. |
| [`VoiceConversationService.ts`](../../../frontend/src/app/voice/voice-conversation.service.ts) | Criação/listagem, preparação de turno e persistência textual. | Evolução de conversa em `d442d81`/`725e17f` e commits seguintes; fora da T-03 inicial. |

## Banco de dados e migrations

- Alteração necessária na T-03 original: não comprovada/nenhuma evidência. O endpoint e sessão inicial não associavam uma conversa.
- Evoluções: migrations para conversas/mensagens/memórias pertencem a etapas posteriores. Esta reconstrução não as atribui à voz T-03 e não altera schema.
- Compatibilidade/rollback: nenhum procedimento de rollback da funcionalidade de voz foi encontrado; T-03 inicial não persistia dados de domínio.

## Contratos de API e integrações

- Endpoints afetados: `POST /api/v1/voice/sessions`; corpo atual inclui `conversationId`, historicamente ausente no commit inicial. Endpoints de turnos/transcrições pertencem às evoluções de persistência.
- Integração externa backend: `/v1/realtime/client_secrets`; browser: `https://api.openai.com/v1/realtime/calls` com SDP.
- Timeouts/retries/idempotência: client backend tem timeouts configuráveis; não foi identificado retry automático para criar client secret. O browser fetch SDP não expõe timeout próprio. Idempotência de transcrição é posterior, baseada em identificador externo no backend.

## Segurança e privacidade

- Autenticação/autorização e propriedade: JWT protege endpoint; identidade vem do subject. Associação e validação de conversa são evolução posterior.
- Validação e dados sensíveis: TTL e limites de config validados; API key permanente nunca deve atravessar o controller; client secret entregue ao browser é temporário mas utilizável pelo cliente durante a validade.
- Segredos e logs: `OpenAIRealtimeProperties` e `RealtimeClientSecret` mascaram seus `toString()`; cliente atual sanitiza tokens em diagnóstico. Não registrar API key, client secret, SDP nem áudio.
- Riscos de confiança: texto de eventos vindo do browser não é prova criptográfica de origem OpenAI. O fluxo de voz não envia áudio ou SDP ao backend. Rate limiter é local à instância.

## Compatibilidade e operação

- Compatibilidade: browser requer APIs modernas de mídia/WebRTC e permissão do usuário; localhost ou HTTPS para captura conforme documentação do projeto. Credencial efêmera tem TTL e o frontend rejeita resposta malformada/expirada.
- Configuração/observabilidade: modelo, voz, chave, TTL, timeouts e limite são configuráveis; request ID/sanitização de erros aparecem no estado atual após hardening.
- Implantação/reversão: chave OpenAI deve estar configurada somente no backend. Procedimento operacional de rollback e validação real de browser/provedor não são comprovados.

## Estratégia de testes

| Cenário/requisito | Tipo de teste | Local | Evidência esperada |
|---|---|---|---|
| Payload client secret, headers, modelo, voz e TTL | Unitário com MockRestServiceServer | `OpenAIRealtimeClientTest` | Requisição esperada/DTO; existe, execução histórica não comprovada. |
| Timeout, erro HTTP, resposta inválida e logs sem segredo | Unitário | `OpenAIRealtimeClientTest` | Tipo de erro/mensagem sanitizada; execução histórica não comprovada. |
| TTL/timeouts inválidos e rate limit | Unitário | `OpenAIRealtimePropertiesTest`, `VoiceSessionRateLimiterTest` | Validação e isolamento entre usuários. |
| JWT e limite de sessão | Integração HTTP | `AuthFlowIntegrationTest` | Sessão exige autenticação e limite gera 429. |
| Permissão, WebRTC, Data Channel, stop e falha | Angular unitário com browser mocks | `voice-webrtc.service.spec.ts`, `voice-session.service.spec.ts`, `voice-assistant.component.spec.ts` | Interações simuladas; não comprovam rede/browser real. |
| Eventos de estado/transcrição, duplicação/status | Angular unitário | `voice-events.service.spec.ts` | Parser/ordem de eventos; cobertura evoluiu após T-03. |
| Cancelamento/tentativas obsoletas | Angular unitário | `voice-webrtc.service.spec.ts` | Cobertura posterior, inclusive commits `0d97721` e `8510b9c`. |

## Riscos e mitigação

| Risco | Probabilidade/impacto | Mitigação/evidência |
|---|---|---|
| Client secret exposto no contexto do browser durante a sessão | Intrínseco ao fluxo cliente WebRTC | TTL limitado, API key permanente permanece no backend; tratar secret como credencial. |
| Mensagem/transcrição do browser não autenticada criptograficamente pela OpenAI | Confirmado como limite de confiança | Não tratar texto como prova de origem; validação/autorização/idempotência de backend são posteriores e não autenticam a fonte OpenAI. |
| APIs WebRTC/permite mic ou rede indisponíveis | Dependente do browser/usuário | Captura e erros tratados; testes mocks não provam compatibilidade real. |
| Callback/await de sessão cancelada altera nova tentativa | Risco na implementação original sem epoch | Evolução posterior adicionou epoch e testes; não inferir que o primeiro snapshot já tinha esse controle. |
| Rate limit local contornado por múltiplas instâncias | Risco arquitetural | Limite é process-local; comportamento distribuído não comprovado. |
| Alteração de API/campos provider incompatível | Dependência externa | Validação estrita do response e mapeamento de erro; sem teste online nesta tarefa. |

## Decisões técnicas

- Decisões que exigem ADR: não foi encontrada ADR específica de WebRTC/Realtime. ADR-001 trata monólito modular; não é decisão específica de voz.
- Decisões reversíveis: modelo/voz/VAD/TTL/timeouts podem ser configurados; mudar transporte ou mover mídia ao backend exigiria nova especificação e análise de segurança/arquitetura.
- Questões em aberto: registros de execução de T-03, teste manual inicial e aprovação original não encontrados; nenhuma suposição de confirmação do provedor por browser.

## Aprovação

- Plano aprovado por: Não comprovado.
- Data: Não comprovada.
- Condições: reconstrução descreve estado inicial e evoluções separadamente.
- Autorização da próxima fase (Tasks): Não aplicável; Tasks aqui são reconstruídas e não autorizam T-04.
