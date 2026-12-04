# SPEC-T-03 — Voz em tempo real

## Identificação e status

- ID: T-03
- Status: Reconstrução documental retrospectiva; não comprova aprovação histórica.
- Tipo: reconstrução retrospectiva
- Responsável: Não comprovado.
- Data e revisão: Reconstruído a partir dos commits `9b3d26d` e evoluções posteriores; não representa a data de uma especificação original.
- Proveniência das informações: reconstrução retrospectiva baseada em código, testes, configuração e histórico Git.

> Este documento não é a especificação original da T-03. Não foi encontrado um artefato SDD original para esta funcionalidade.

## Contexto e problema

O Jarvis precisava permitir uma conversa por voz no navegador usando a OpenAI Realtime API. A implementação inicial adicionou um endpoint autenticado no backend para solicitar uma credencial efêmera usando a chave permanente do servidor. O frontend usa essa credencial para conectar o browser diretamente à OpenAI via WebRTC. O commit `9b3d26d` é a primeira implementação rastreável; `9e548de` completou ajustes subsequentes do fluxo WebRTC.

No snapshot inicial, o endpoint não recebia `conversationId`, não criava nem persistia conversas e a interface apresentava transcrições na memória do componente. Persistência, preparação de turnos com contexto, seleção e retomada de conversas, correlação de eventos para persistência e controle de tentativas concorrentes são evoluções posteriores, documentadas separadamente abaixo.

Evidências principais: [`VoiceSessionController`](../../../backend/src/main/java/com/jarvis/ai/voice/controller/VoiceSessionController.java), [`OpenAIRealtimeClient`](../../../backend/src/main/java/com/jarvis/ai/voice/client/OpenAIRealtimeClient.java), [`VoiceWebRTCService`](../../../frontend/src/app/voice/voice-webrtc.service.ts), [`VoiceEventsService`](../../../frontend/src/app/voice/voice-events.service.ts) e commits identificados neste documento.

## Objetivos

- Permitir iniciar uma sessão OpenAI Realtime pelo browser depois de obter uma credencial efêmera do backend autenticado.
- Capturar áudio no browser e estabelecer uma chamada WebRTC diretamente com o endpoint Realtime.
- Apresentar transcrições e estados de voz na interface e liberar os recursos locais ao encerrar.
- Manter a chave OpenAI permanente no backend.

## Fora de escopo

- Afirmar que os requisitos abaixo foram aprovados antes da implementação; isso não foi comprovado.
- Atribuir à T-03 inicial persistência de conversa/mensagens, recuperação de histórico/memórias, retomada por `conversationId`, idempotência de mensagens ou controle `sessionEpoch`.
- Transmitir áudio ou SDP ao backend.
- Afirmar que o browser ou uma transcrição recebida dele oferece prova criptográfica de origem OpenAI.
- Descrever o comportamento proprietário interno do modelo como garantia do Jarvis.

## Usuários e cenários

| Usuário/ator | Cenário | Resultado esperado |
|---|---|---|
| Usuário autenticado | Inicia conversa por voz no navegador | Backend solicita uma credencial efêmera; navegador obtém microfone e negocia WebRTC com OpenAI. |
| Usuário | Fala e recebe resposta falada | Eventos de transcrição/estado são apresentados; mídia de áudio trafega pela conexão WebRTC. |
| Usuário | Nega permissão, perde conexão ou encerra sessão | Interface apresenta erro/estado e recursos WebRTC e tracks locais são liberados. |

## Estado atual do sistema

- Comportamento confirmado: `POST /api/v1/voice/sessions` requer autenticação JWT; atualmente requer `conversationId` e valida sua propriedade. O backend limita a criação de sessões por usuário e solicita client secret à OpenAI. O frontend faz `getUserMedia`, cria `RTCPeerConnection` e Data Channel, envia SDP ao endpoint Realtime direto e reproduz o áudio remoto.
- Implementação inicial comprovada: em `9b3d26d`, o endpoint autenticado não tinha corpo de requisição/conversa; o frontend obtinha microfone, solicitava sessão, negociava SDP e consumia eventos/transcrições sem persistência. `9e548de` contém ajustes para completar a integração inicial.
- Evoluções posteriores comprovadas: `d442d81` prepara turno persistido e contexto; `725e17f` coordena a resposta com esse contexto e inclui `create_response:false`; `1c5f1f5` corrige ordem do contexto; `0d97721` permite retomar conversa selecionada; `8510b9c` fortalece teste de aquisição tardia do microfone.
- Estado atual comprovado: a credencial é efêmera e validada pelo cliente, porém é entregue ao browser para autenticar a negociação WebRTC. A sessão do provedor é nova por conexão. O backend não recebe áudio nem SDP neste fluxo.
- Lacunas: não há prova de logs/CI ou resultados de testes executados historicamente nesta documentação. Não foi localizado registro de teste manual OpenAI/navegador em T-03. O código não oferece vinculação criptográfica das mensagens/transcrições de navegador à OpenAI.

## Requisitos funcionais

| ID | Requisito reconstruído | Proveniência | Prioridade |
|---|---|---|---|
| FR-01 | Uma chamada autenticada deve solicitar ao backend uma nova credencial efêmera Realtime. | Implementação inicial comprovada em `9b3d26d`; estado atual comprovado. | Alta |
| FR-02 | A chave OpenAI permanente deve ser usada somente pelo cliente HTTP backend para criar a credencial. | Implementação inicial comprovada em `9b3d26d`; estado atual comprovado. | Alta |
| FR-03 | O browser deve solicitar permissão de microfone e enviar o áudio pela mídia WebRTC diretamente à OpenAI. | Implementação inicial comprovada em `9b3d26d`. | Alta |
| FR-04 | O browser deve negociar a sessão por oferta SDP com `https://api.openai.com/v1/realtime/calls`, usando credencial efêmera, e aplicar a resposta SDP. | Implementação inicial comprovada em `9b3d26d`. | Alta |
| FR-05 | O browser deve abrir Data Channel para eventos Realtime e apresentar estados/transcrições reconhecidos. | Implementação inicial comprovada em `9b3d26d`; eventos atuais têm evoluções posteriores. | Alta |
| FR-06 | A interface deve permitir parar a sessão e liberar peer, canal, elemento de áudio e tracks do microfone. | Implementação inicial comprovada em `9b3d26d`; cancelamento concorrente foi fortalecido depois. | Alta |
| FR-07 | Quando uma resposta Realtime falhar ou não puder ser negociada, a interface deve receber erro tratável sem expor a chave permanente. | Implementação inicial comprovada por handler/testes; diagnóstico foi fortalecido em `e844762`. | Alta |
| FR-08 | Preparar/persistir turnos, inserir contexto histórico e memórias antes de solicitar uma resposta. | Evolução posterior comprovada em `d442d81` e `725e17f`; não pertence à implementação inicial. | — |
| FR-09 | Associar sessão à conversa selecionada ou criar uma conversa quando nenhuma estiver selecionada. | Evolução posterior comprovada em `725e17f`/`0d97721`; não pertence à implementação inicial. | — |
| FR-10 | Impedir que recursos e callbacks de uma tentativa de voz antiga alterem uma nova tentativa. | Evolução posterior comprovada em `0d97721` e testes ampliados em `8510b9c`. | — |

## Requisitos não funcionais

| ID | Requisito mensurável/verificável | Proveniência | Método de validação |
|---|---|---|---|
| NFR-01 | Chave permanente OpenAI não é incluída no DTO entregue ao browser; client secret é validado e tem expiração. | Confirmado no cliente Java/DTO e serviço Angular. | Testes do cliente/propriedades e inspeção de resposta; execução não comprovada. |
| NFR-02 | Requisições HTTP do backend à OpenAI têm timeout de conexão e resposta configuráveis e positivos. | Estado atual comprovado; initial config inclui valores configurados. | `OpenAIRealtimeClientConfig`, `OpenAIRealtimeProperties` e testes. |
| NFR-03 | Cada sessão deve liberar recursos locais no stop/falha; operações assíncronas obsoletas não devem assumir estado corrente. | Limpeza inicial comprovada; proteção de concorrência é evolução posterior. | Testes WebRTC de limpeza/cancelamento; execução não comprovada. |
| NFR-04 | Endpoint de sessão deve ser autenticado e limitar solicitações por usuário. | Implementação inicial comprovada por controller/service/rate limiter e teste integrado. | Teste de segurança/rate limit existente; execução histórica não comprovada. |

## Segurança e privacidade

- Identidade, autenticação e autorização: o principal JWT fornece o UUID de usuário no endpoint. Na T-03 inicial a sessão era identificada para limite/safety identifier; validação de propriedade de conversa só entrou quando a API passou a receber `conversationId` em `725e17f`.
- Isolamento e propriedade dos dados: o fluxo inicial não persistia dados de conversa. Estado atual valida a conversa pelo principal autenticado antes de emitir credencial. Mensagens são protegidas pelos respectivos serviços/endpoints de conversa, evolução posterior.
- Dados sensíveis, retenção e logs: a chave permanente fica em propriedades backend; o client secret é enviado ao browser porque ele é necessário para WebRTC. O DTO e properties sobrescrevem `toString()` para mascarar valores. Não ler `.env`; não registrar credenciais/SDP/áudio. A entrega ao browser significa que a credencial efêmera fica exposta ao contexto do cliente durante seu prazo de validade.
- Entradas e integrações externas: backend chama `https://api.openai.com/v1/realtime/client_secrets`; browser envia SDP ao endpoint `/v1/realtime/calls`. O backend usa rate limit local por usuário e configura TTL entre 10 e 7200 segundos, atualmente default 600 segundos.
- Ameaças ou limites de confiança: o código não comprova que eventos/transcrições emitidos pelo browser tenham autenticidade criptográfica OpenAI. O browser é cliente não confiável; não enviar áudio, SDP, tokens ou segredos permanentes a logs/armazenamento. Rate limiter é em memória por instância, não um limite global distribuído.

## Contratos e integrações

- API atual: `POST /api/v1/voice/sessions`, JWT obrigatório; corpo atual `{"conversationId":"<UUID>"}`; resposta atual `RealtimeClientSecret` inclui `value`, `expiresAt`, `sessionId`, `model`, sem cache (`no-store`, `Pragma: no-cache`). Na implementação inicial, comprovada em `9b3d26d`, o POST não tinha body e a chamada do frontend enviava `{}`.
- Integrações externas: backend `POST /v1/realtime/client_secrets` com API key permanente e `OpenAI-Safety-Identifier`; frontend `POST https://api.openai.com/v1/realtime/calls` com `application/sdp` e client secret efêmero.
- Configuração comprovada no estado atual: default `gpt-realtime-2.1-mini`, voz `marin`, transcrição `gpt-live-transcribe`, idioma `pt`, VAD `server_vad`, `interrupt_response:true`, `create_response:false`, redução de ruído `near_field`, saída `audio`. `create_response:false` foi introduzido em evolução de contexto, não atribuído à primeira implementação.
- Timeout: backend client usa connect timeout default 3s e response timeout 10s, ambos configuráveis e validados positivos. Limites/timeout do fetch de negociação SDP no browser não são configurados explicitamente pelo adapter.
- Falhas: handler mapeia conversa ausente 404, requisição inválida 400, rate limit 429, falha/limite do provedor 502/503, timeout 504. Detalhes do provedor são sanitizados nos logs/respostas de estado atual; diagnóstico foi aprimorado depois do primeiro commit.

## Critérios de aceitação

| ID | Dado / quando / então | Evidência verificável |
|---|---|---|
| AC-01 | Dado usuário autenticado, ao solicitar sessão, então backend chama o endpoint client secrets usando chave de servidor e retorna somente os campos de credencial/metadados necessários. | `VoiceSessionController`, `OpenAIRealtimeClientTest`; teste de controller/auth no `AuthFlowIntegrationTest`. Execução histórica não comprovada. |
| AC-02 | Dada credencial válida, ao iniciar voz, então o browser obtém microfone, estabelece peer/channel e aplica SDP answer. | `VoiceWebRTCService`, `VoiceBrowserAdapter`, `voice-webrtc.service.spec.ts`. |
| AC-03 | Dado evento de transcrição, então texto/estado são disponibilizados à UI sem enviar áudio/SDP ao backend. | `VoiceEventsService`, componente e teste de evento/componente. |
| AC-04 | Dado stop/falha, então canal/peer/microfone/áudio são limpos. | `VoiceWebRTCService.stop()` e specs de limpeza. |
| AC-05 | Dado evento atrasado após cancelamento, então não deve afetar sessão nova. | Critério de evolução posterior; specs adicionadas/fortalecidas em `0d97721` e `8510b9c`. |
| AC-06 | Dado resposta não concluída ou transcrição duplicada, então não persistir/exibir como final mais de uma vez. | Critério de evolução posterior de persistência em `d442d81`/`725e17f` e specs de eventos/serviço. |

## Cenários de teste

- Unitários: payload/configuração e erros do cliente OpenAI; TTL/timeouts; rate limiter; processamento de eventos; validação da resposta HTTP Angular.
- Integração: autenticação e rate limit no endpoint de sessão; proteção da conversa por usuário após associação com conversationId.
- Interface/fluxo manual: permissão de microfone, negociação WebRTC real, reprodução e parada em browser compatível; execução manual histórica não comprovada.
- Segurança, concorrência e falhas: segredo não aparece no DTO/log; erros OpenAI classificados; stop repetido, permissão atrasada, resposta SDP atrasada e callback de sessão antiga; a cobertura de cancelamento/concorrência é evolução posterior.

## Dependências e restrições

- Dependências confirmadas: Java 21/Spring Boot, Spring Security e JDBC; Angular/HttpClient/RxJS; browser com `getUserMedia`, RTCPeerConnection e Data Channel; acesso ao serviço OpenAI Realtime; PostgreSQL para autenticação e conversas atuais.
- Restrições técnicas/operacionais: microfone exige permissão e contexto seguro (localhost/HTTPS); chave permanente somente no backend; browser conecta diretamente à OpenAI; backend não encaminha mídia nem SDP.
- Compatibilidade de dados: T-03 inicial não tinha dados de conversa. Persistência e migrations de conversa pertencem a evoluções posteriores.

## Hipóteses e questões em aberto

| Item | Tipo (hipótese/pergunta) | Como confirmar | Estado |
|---|---|---|---|
| Existia uma especificação/aceitação original aprovada para T-03? | Pergunta | Localizar artefatos históricos ou aprovação externa ao repositório. | Não comprovado. |
| A primeira implementação foi testada manualmente contra OpenAI Realtime? | Pergunta | Encontrar gravação/log contemporâneo sem credenciais ou registro de release. | Não comprovado. |
| Modelo/voz originais foram exatamente iguais aos defaults atuais? | Pergunta | Inspecionar configuração de `9b3d26d` e evolução por commit. | Defaults atuais são `gpt-realtime-2.1-mini`/`marin`; valores de execução dependem de ambiente e não são comprovados. |
| A rede/browser garante que client secret não possa ser lido por extensões ou scripts comprometidos? | Pergunta | Avaliação de ameaça do ambiente cliente. | Fora do que o repositório comprova. |

## Aprovação

- Escopo aprovado por: Não comprovado para a implementação histórica.
- Data: Não comprovada.
- Decisões/condições: este documento reconstrói evidências e separa T-03 inicial de evoluções T-04.
- A próxima fase autorizada é somente: Não aplicável; esta documentação não autoriza implementação nem inicia T-04.
