# PLAN-T-05 — Histórico reativo de conversas

## Referência e status

- Especificação relacionada: [T-05 — Histórico reativo de conversas](spec.md).
- Status: Aguardando aprovação.
- Revisão/data: 2026-12-04; primeira versão do plano.

> Este plano descreve a abordagem proposta para revisão. Não autoriza Tasks ou implementação. Nenhum teste foi executado nesta etapa.

## Diagnóstico do código existente

### Fluxos e contratos atuais

#### Turno do usuário

| Etapa | Componente/método | Entrada → saída | Identidade, erros e dependências |
|---|---|---|---|
| Evento Realtime | `VoiceWebRTCService.start` liga `RTCDataChannel.onmessage` a `VoiceEventsService.handleMessage`; este processa transcrição final e commit do item. | JSON de evento → eventos tipados `user-turn-final` e `user-turn-committed`. | `itemId` e `event_id`; IDs deduplicados pelo serviço de eventos. Deltas não são persistidos. |
| Correlação/ordenação | `VoiceWebRTCService.handleEvent` e `pumpTurns`. | Transcrição final + commit → chamada serializada ao backend. | Correlaciona por `itemId`; espera ambos e não processa item já em `processedItems`. Estado e callbacks são isolados pelo `sessionEpoch`. |
| Persistência | `persistAndRespond` chama `VoiceConversationService.prepareTurn`. | `conversationId` capturado, conteúdo final e `externalEventId` → `VoiceTurnResponse.persistedMessage` e contexto. | `VoiceConversationService.prepareTurn` retenta uma vez falhas de rede/5xx com a mesma chave e valida campos do retorno. |
| Backend | `ConversationController.prepareVoiceTurn` → `VoiceTurnPreparationService.prepare` → `ConversationService.addVoiceUserTranscript` → `ConversationMessageRepository.save`. | DTO validado → mensagem persistida e contexto limitado. | Controller deriva usuário do JWT; serviço valida proprietário. O repositório usa índice único + `ON CONFLICT DO NOTHING`; repetição devolve a mensagem existente. |
| UI atual | `VoiceWebRTCService.persistAndRespond` publica `transcript` após confirmar papel/chave; `ConversationHistoryComponent` não assina esses eventos. | Mensagem confirmada → transcript local no componente de voz; nenhuma atualização do painel histórico. | Falha não gera publicação local. A conclusão HTTP pode chegar depois de `stop`; hoje a guarda de época pode impedir a publicação local mesmo após persistência confirmada. |

#### Resposta do assistente

| Etapa | Componente/método | Entrada → saída | Identidade, erros e dependências |
|---|---|---|---|
| Correlação Realtime | `VoiceEventsService.handleMessage` para `response.output_audio_transcript.done` e `response.done`. | Deltas/final/status → `assistant-transcript-ready` somente quando transcrição final e status `completed` estão correlacionados. | `responseId`, `itemId`, `contentIndex`; gera `realtime:assistant:{responseId}:{itemId}:{contentIndex}`. Duplicatas são suprimidas. |
| Persistência | `VoiceWebRTCService.persistAssistantTranscript` chama `VoiceConversationService.persistAssistantTranscript`. | `conversationId` da sessão, texto final e chave estável → DTO retornado pelo backend. | Serviço retenta uma vez falhas transitórias com a mesma chave e valida role, texto, chave e ID. |
| Backend | `ConversationController.addAssistantTranscript` → `ConversationService.addVoiceAssistantTranscript` → `ConversationMessageRepository.save`. | Conteúdo/chave → `ConversationMessageResponse`. | Proprietário é derivado do JWT; conversa validada; backend define role/source e banco deduplica. O backend não atesta criptograficamente origem OpenAI ou status Realtime. |
| UI atual | `VoiceWebRTCService.persistAssistantTranscript`. | Confirmação backend → transcript local de assistente. | A guarda `active`/`sessionEpoch` impede alterações de sessão antiga, mas também pode descartar a notificação local de uma gravação que terminou depois de `stop()`. |

#### Histórico, seleção, paginação e ordenação

- `ConversationHistoryComponent.ngOnInit/loadInitial` carrega lista em páginas de 20; a seleção restaurada só é aceita depois de validação pela lista autenticada. `openConversation` busca mensagens em página de 100. `loadMoreMessages` pede páginas sucessivas e adiciona seus itens.
- A seleção única fica em `ConversationSelectionService`; a Home passa a seleção atual ao componente de voz. `VoiceWebRTCService.start` captura o ID uma vez e associa a nova sessão à conversa selecionada ou cria uma nova conversa se não houver seleção.
- O histórico usa `selectionRequest` para ignorar resposta de conversa selecionada obsoleta e `listGeneration` para ignorar resultados de lista antigos. Hoje a resposta da primeira página de mensagens substitui o array atual (`messages.set(page.items)`), então um evento reativo recebido durante o fetch exigirá reconciliação em vez de substituição.
- `ConversationMessageRepository.findPageByConversationAndUserId` ordena por `created_at, id` em ordem crescente; `findRecent...` também devolve os itens cronologicamente. O ID desempata timestamps iguais.
- A lista mostra título e `updatedAt`; `ConversationRepository.findPageByUserId` ordena por `updated_at DESC, id` (ID ascendente no desempate). A persistência atual avança `updated_at` e `last_message_at` para o máximo entre o valor existente e o `createdAt` da mensagem.
- A superfície `VoiceConversationService` já combina chamadas HTTP e modelos de conversa, mas as interfaces de `persistedMessage` e `PersistedAssistantTranscript` não expõem todo o `ConversationMessageResponse`. A implementação deve ampliar a tipagem/validação frontend, sem mudar JSON ou APIs.

### Padrões que devem ser preservados

- Controllers derivam o owner do JWT; nenhum identificador de usuário vem do frontend.
- Serviços/repositórios mantêm isolamento por proprietário e idempotência existente.
- API continua fonte de verdade para carga inicial, paginação e reabertura.
- `VoiceEventsService` continua responsável por protocolo Realtime e estados transitórios; não deve virar armazenamento de histórico.
- `sessionEpoch` continua protegendo estado WebRTC, callbacks e recursos da tentativa ativa.
- O fluxo browser ↔ OpenAI por WebRTC, contratos HTTP, banco, autenticação e funcionalidades T-03/T-04 não mudam.

### Evidências e lacunas

- Arquivos centrais: [ConversationHistoryComponent](../../../frontend/src/app/conversations/conversation-history.component.ts), [HomeComponent](../../../frontend/src/app/home.component.ts), [ConversationSelectionService](../../../frontend/src/app/conversations/conversation-selection.service.ts), [VoiceWebRTCService](../../../frontend/src/app/voice/voice-webrtc.service.ts), [VoiceEventsService](../../../frontend/src/app/voice/voice-events.service.ts) e [VoiceConversationService](../../../frontend/src/app/voice/voice-conversation.service.ts).
- Contratos backend: [ConversationController](../../../backend/src/main/java/com/jarvis/ai/conversation/controller/ConversationController.java), [ConversationService](../../../backend/src/main/java/com/jarvis/ai/conversation/service/ConversationService.java), [VoiceTurnPreparationService](../../../backend/src/main/java/com/jarvis/ai/conversation/service/VoiceTurnPreparationService.java), [ConversationMessageRepository](../../../backend/src/main/java/com/jarvis/ai/conversation/repository/ConversationMessageRepository.java) e DTO [ConversationMessageResponse](../../../backend/src/main/java/com/jarvis/ai/conversation/dto/ConversationMessageResponse.java).
- Testes atuais: `conversation-history.component.spec.ts`, `home.component.spec.ts`, `voice-conversation.service.spec.ts`, `voice-events.service.spec.ts`, `voice-webrtc.service.spec.ts`, `ConversationMessageControllerIntegrationTest` e `VoiceTurnControllerIntegrationTest`. Cobrem as camadas separadas, não o caminho de ponta a ponta Angular entre resposta de persistência e histórico aberto.

## Arquitetura proposta

### Componentes e responsabilidades

1. **Novo `ConversationMessageEventsService` (nome provisório):** serviço Angular root-scoped com contrato tipado para emitir notificações de mensagens já persistidas. Será um `Subject` sem replay e sem coleção histórica própria. A mensagem do evento seguirá o DTO de histórico existente; `conversationId` deve ser validado e coincidir com a conversa capturada pela chamada.
2. **`VoiceConversationService`:** ampliar os tipos/validação dos retornos de persistência para expor a mensagem canônica completa (`id`, `conversationId`, `role`, `content`, `source`, `externalEventId`, `createdAt`). Não alterar endpoints, payloads ou respostas backend.
3. **`VoiceWebRTCService`:** capturar `conversationId` em variável local antes de cada operação HTTP; após resposta válida, publicar a mensagem confirmada no serviço de eventos. A publicação durável não deve depender de a sessão permanecer ativa, mas alterações do estado de voz, `response.create` e callbacks seguem protegidos pelo `sessionEpoch`.
4. **`ConversationHistoryComponent`:** assinar eventos no ciclo de vida da tela, filtrar mensagem pelo `conversationId`, mesclar pelo ID persistido e ordenar usando o mesmo critério do backend. Ao destruir o componente, remover a assinatura. A tela continua sendo dona do único array de mensagens renderizado.
5. **API:** nenhuma alteração. Sem componente inscrito, o evento transitório pode ser descartado; próxima abertura/seleção consulta a API e recupera o estado persistido.

Evento conceitual (não é contrato HTTP novo):

```ts
interface PersistedConversationMessageEvent {
  conversationId: string;
  message: ConversationHistoryMessage;
}
```

O `conversationId` deve ser o da solicitação capturada e também corresponder ao campo `message.conversationId` retornado. Não incluir `userId`, texto de delta, estado de sessão, token ou credencial.

### Fluxo principal e falhas/cancelamento

```text
Realtime event → correlation/session handler → existing POST API
    → backend validates owner + persists/idempotently returns DTO
    → validate complete DTO and captured conversationId
    → publish persisted-message event
    → history merges by persisted id, filters conversation, sorts chronologically
```

- Usuário: publicar apenas após `prepareTurn` retornar DTO validado. O processamento do contexto e a criação de `response` continuam sujeitos à sessão ativa; uma gravação confirmada pode atualizar histórico mesmo se a sessão já tiver sido encerrada.
- Assistente: `VoiceEventsService` continua exigindo transcript final correlacionado e status `completed`. Só publicar após `persistAssistantTranscript` retornar DTO validado.
- Falha/retentativa: falha definitiva não publica evento. Retry existente mantém a chave externa. Se o servidor gravou mas a primeira resposta se perdeu, repetição retorna o DTO original; dedupe de UI por `id` impede duplicata.
- Resposta tardia de sessão antiga: usar a variável local com o `conversationId` capturado; publicar somente o DTO persistido para aquela conversa. Nunca atribuir ao valor da seleção atual, nem permitir alteração do estado/callbacks da sessão nova.
- Quando o componente está ausente: não reter lista no serviço de eventos; reabertura busca a API.

### Alternativas consideradas e motivo da escolha

| Alternativa | Consequência | Decisão proposta |
|---|---|---|
| Serviço compartilhado com eventos tipados e sem retenção de coleção | Desacopla o produtor de persistência do componente; mantém um único estado renderizado; evento sem consumidor não vira cache concorrente. | Preferida. Serviço pequeno, sem dependência externa; emitir somente DTO após confirmação. |
| Usar diretamente `VoiceEventsService` | Esse serviço é barramento de protocolo e estado transitório; `clear()` é chamado no começo/fim da sessão e eventos ocorrem antes da persistência. | Rejeitada: mistura domínios e pode limpar/propagar como persistido algo que ainda não foi salvo. |
| Guardar estado consolidado completo em serviço singleton | Facilita consumidores múltiplos, mas cria segundo histórico e política de retenção/invalidação. | Não recomendado: a tela e a API já têm estado; maior risco de divergência/memória retida. |
| Reconsultar API depois de cada mensagem | API autoritativa, porém gera uma chamada por mensagem, concorre com paginação e exige reconciliação igualmente. | Não recomendado para cada mensagem. Reconsulta controlada somente para reconciliar a lista de conversas, se alternativa A não for aprovada. |
| Polling, WebSocket ou mensageria | Suporte a propagação entre clientes, com custo de rede/infraestrutura. | Fora de escopo; não há necessidade para notificar a tela que recebeu a própria confirmação HTTP. |

## Componentes e arquivos

| Área/arquivo | Alteração proposta | Justificativa |
|---|---|---|
| `frontend/src/app/conversations/conversation-message-events.service.ts` (novo, nome provisório) | Criar Subject tipado sem replay/cache de mensagens. | Transporte interno para mensagens confirmadas entre produtor e histórico. |
| `frontend/src/app/voice/voice-conversation.service.ts` | Alinhar tipos e validação dos dois retornos de persistência ao DTO canônico existente. | Expor ID persistido, conversa, role/source e timestamp sem mudar API. |
| `frontend/src/app/voice/voice-webrtc.service.ts` | Publicar mensagens confirmadas de usuário e assistente; capturar ID local para chamadas e resposta tardia. | Fechar a lacuna entre persistência e tela sem deixar sessão antiga mudar estado atual. |
| `frontend/src/app/conversations/conversation-history.component.ts` | Assinar/desassinar eventos; mesclar IDs, filtrar conversa e ordenar; atualizar resumo da lista conforme decisão. | Refletir mensagens confirmadas no estado de tela existente e tratar concorrência com fetch. |
| `frontend/src/app/conversations/conversation-history.component.spec.ts` | Ampliar cobertura de confirmação, duplicação, filtro, fetch concorrente, paginação e teardown. | Testar integração de estado do histórico. |
| `frontend/src/app/voice/voice-webrtc.service.spec.ts` | Ampliar cobertura de persistência tardia após stop/novo epoch, mantendo proteção de callbacks. | Provar que resultado confirmado vai à conversa original sem contaminar sessão nova. |
| `frontend/src/app/voice/voice-conversation.service.spec.ts` | Testar DTO completo e validações de conversationId/role/source/ID. | Garantir evento baseado em resposta validada. |
| `frontend/src/app/voice/voice-events.service.spec.ts` | Sem mudança esperada; manter regressão de correlação de transcrição e `response.done`. | O domínio desse serviço permanece protocolo Realtime. |
| Backend Java, migrations e endpoints | Nenhuma alteração prevista. | Contratos existentes retornam DTO com identidade/timestamp; persistência/owner/idempotência já cobertos. |

## Backend e frontend

- Backend: não muda. `ConversationController` usa JWT; serviços verificam propriedade; `ConversationMessageRepository` e índice único mantêm idempotência. Os Testcontainers existentes podem seguir como testes de regressão, sem alterar código Java ou migrations.
- Frontend: novo canal efêmero de notificações; tipos da resposta alinhados ao DTO; publicação após confirmação; mesclagem pelo ID na tela; ordenação conforme API; resumo da conversa atualizado conforme decisão aprovada.
- Limites de responsabilidade: `VoiceEventsService` correlaciona eventos OpenAI; `VoiceWebRTCService` orquestra turnos e solicita persistência; `VoiceConversationService` trata HTTP/DTO; novo serviço transporta notificações confirmadas; histórico mantém apenas estado de apresentação/páginas.

## Banco de dados e migrations

- Alteração necessária: não.
- Nova migration e estratégia: nenhuma.
- Compatibilidade, dados existentes e rollback operacional: sem mudança de dados/servidor; remoção/reversão da alteração Angular não exige rollback de schema.

## Contratos de API e integrações

- Endpoints/eventos afetados: nenhum contrato HTTP novo ou alterado. Consumidos os endpoints existentes `POST /voice-turns`, `POST /assistant-transcripts`, `GET /conversations` e `GET /conversations/{id}/messages`.
- Compatibilidade e versionamento: a interface Angular deverá tipar os campos que o servidor já retorna; não exigir campos adicionais.
- Timeouts, retries, idempotência e falhas externas: preservar retry único atual para rede/5xx com chave estável, índice/ON CONFLICT do banco e validações existentes. Publicação interna ocorre após validação da resposta; falha definitiva não publica. Persistência confirmada após encerramento ainda informa o histórico pela conversa capturada, sem retomar voz.

## Segurança e privacidade

- Autenticação/autorização e propriedade: inalteradas; owner exclusivamente do JWT. O frontend não passa `userId` nem toma evento interno como autorização.
- Validação e dados sensíveis: só aceitar DTO validado do serviço HTTP; conferir igualdade entre conversationId capturado e retornado. Não inserir texto de eventos Realtime crus no histórico confirmado.
- Segredos e logs: nenhum token, client secret, SDP ou áudio no evento ou armazenamento. Não adicionar logging de conteúdo de mensagem.
- Riscos de confiança entre cliente e servidor: o sucesso HTTP significa que o backend persistiu texto sob usuário autorizado; não atesta origem criptográfica OpenAI. O status `completed` continua uma observação cliente já aplicada pelo fluxo de voz.

## Compatibilidade e operação

- Compatibilidade com clientes/dados existentes: backend e dados são compatíveis sem alterações; histórico carregado antes da nova versão segue sendo obtido pela API.
- Configuração e observabilidade: nenhuma variável de ambiente ou métrica nova necessária; erros de HTTP continuam exibidos pela UI de voz, enquanto nenhum evento é emitido.
- Implantação e reversão: alteração somente Angular; frontend anterior continua utilizando os endpoints atuais. Sem migração ou coordenação de deploy com backend.

## Estratégia de testes

Não executar nesta fase. Na etapa Implement, usar os scripts/testes existentes Angular; não é necessário teste backend novo se o contrato permanecer idêntico.

| Cenário/requisito | Tipo de teste | Local | Evidência esperada |
|---|---|---|---|
| AC-01, FR-01: turno usuário confirmado | Angular unitário/integrado com HTTP simulado | `voice-webrtc.service.spec.ts`, `conversation-history.component.spec.ts` | O evento com DTO/ID do backend chega à tela da conversa correta; antes da resposta HTTP não chega. |
| AC-02, FR-01: assistente completed + persistido | Angular unitário/integrado | `voice-events.service.spec.ts`, `voice-webrtc.service.spec.ts`, `conversation-history.component.spec.ts` | Só transcript final correlacionado e confirmado é publicado no canal; o painel mostra o DTO. |
| AC-03, FR-07: falha, cancelamento ou incomplete | Angular unitário | testes de voz/histórico | Sem publicação quando API falha ou resposta Realtime é incompleta/cancelada. |
| AC-04, FR-03, NFR-03: evento/API/retry repetidos | Angular unitário | `conversation-history.component.spec.ts` e `voice-conversation.service.spec.ts` | Um item por ID persistido, mesma chave no retry. |
| AC-05/06, FR-02/06, NFR-02: isolamento/troca seleção | Angular integrado com duas conversas | `voice-webrtc.service.spec.ts` e histórico | Confirmação vai à conversa capturada, não à seleção posterior. |
| AC-07, FR-04: timestamps iguais | Angular unitário com fixtures | `conversation-history.component.spec.ts` | Ordenação cronológica e desempate idênticos ao backend. |
| AC-08, FR-08: páginas/reabertura com evento | Angular unitário com promises controladas | `conversation-history.component.spec.ts` | Mesclagem sem perda/duplicata; paginação ainda aponta a página correta; reabertura chama GET. |
| AC-09, NFR-04: consulta antiga | Angular unitário concorrente | `conversation-history.component.spec.ts` | Resultado obsoleto é mesclado/rejeitado sem apagar eventos e sem mudar seleção. |
| AC-10, FR-07: resposta tardia após stop e nova sessão | Angular unitário com promises deferred | `voice-webrtc.service.spec.ts` | Mensagem confirmada é notificada usando conversa antiga; estado/callbacks/recursos da sessão nova permanecem inalterados. |
| AC-11, FR-05: data e posição na lista | Angular unitário | `conversation-history.component.spec.ts` | `updatedAt` e ordem refletem a política aprovada, mantendo seleção por ID e sem campos novos. |
| AC-12, NFR-06/07: sem polling/retenção/subscrição antiga | Angular lifecycle | `conversation-history.component.spec.ts` | Nenhuma chamada recorrente; teardown remove listener; recriação recupera via API. |
| Contrato backend persistente | Testes existentes de integração PostgreSQL 17; sem mudanças | `ConversationMessageControllerIntegrationTest`, `VoiceTurnControllerIntegrationTest` | Regressão dos DTOs, ordem, isolamento e idempotência; execução futura reportada separadamente. |
| Fluxo sem OpenAI real | Teste Angular com VoiceEventsService + mocks HTTP | specs Angular acima | Confirmação do histórico demonstrada sem credenciais, tráfego real ou consumo de API. |

## Riscos e mitigação

| Risco | Probabilidade/impacto | Mitigação |
|---|---|---|
| Publicar uma mensagem da conversa selecionada atual, não da sessão que a persistiu. | Média/alta | Capturar `conversationId` em variável local antes do await; conferir valor do DTO retornado; teste troca de seleção. |
| Guard `sessionEpoch` descartar resultado que o backend confirmou após stop. | Alta/média | Separar publicação do evento persistido das alterações de estado da sessão; testar stop e sessão nova durante HTTP pendente. |
| Resposta HTTP carregar array antigo e apagar evento recebido durante o fetch. | Média/alta | Mesclar por ID em vez de `set(page.items)` quando uma resposta pode concorrer; manter request/generation checks para seleção obsoleta. |
| Duplicação entre evento e listagem ou retry idempotente. | Média/média | Chave visual é `message.id`; chave externa continua somente para idempotência do backend. |
| Serviço root acumular conteúdo de transcrição ou usar o canal Realtime e ser limpo em stop. | Baixa/alta | Subject transitório sem replay/cache; serviço dedicado e teardown do consumidor. |
| Reordenar lista ao persistir pode deslocar visualmente itens enquanto o usuário interage. | Média/média | Tornar atualização previsível, manter seleção por ID/foco e validar comportamento com usuário; aprovação pendente abaixo. |
| Atualizar `updatedAt` a partir do timestamp da mensagem pode divergir do `GREATEST(updated_at, createdAt)` em resposta fora de ordem ou estado multi-cliente. | Baixa/média | Atualizar como `max(valor conhecido, createdAt)` apenas no contexto local; se necessário garantir resumo canônico, usar reconsulta controlada; não inventar campo. |
| Paginação offset e inserção simultânea mudarem fronteira de página. | Baixa/média | Mesclar por ID, ordenar resultado e testar evento durante `loadMoreMessages`; se a mensagem entrar antes de fronteira carregada, revalidar páginas afetadas com consulta controlada. |
| Confirmação de persistência ser interpretada como atestado OpenAI. | Baixa/alta | Nomear canal como mensagem persistida; manter limitação documentada e não alterar trust model nesta tarefa. |

## Decisão sobre atualização da lista de conversas

Campos atuais: título e `updatedAt`; `lastMessageAt` existe no DTO de resumo mas não é exibido. Backend ordena por `updated_at DESC, id ASC`. Message DTO não traz o resumo inteiro, mas retorna `createdAt`; a gravação usa esse instante para avançar `updated_at`/`last_message_at` via `GREATEST`.

| Alternativa | Benefícios | Custos/consequências |
|---|---|---|
| A. Após mensagem confirmada, atualizar localmente `updatedAt = max(updatedAt atual, message.createdAt)` e reordenar as conversas já carregadas com o mesmo comparador do backend. | Sem request adicional; lista reflete atividade logo após confirmação; compatível com campos existentes. | Card pode mudar de posição enquanto o usuário lê a lista; estado em múltiplas páginas requer remoção/deduplicação e preservação de seleção/foco. O resumo não é uma resposta nova do endpoint de conversa. |
| B. Reconsultar `GET /conversations` após confirmação e mesclar as páginas atuais. | Mantém valores canônicos do backend, inclusive se outra sessão/cliente já atualizou a conversa. | Request extra por confirmação ou batching; resposta concorrente pode alterar paginação e posição; exige proteção de geração/seleção. |
| C. Atualizar só a data e ordenar apenas na próxima consulta. | Evita deslocamento imediato na lista durante o uso. | Ordem visível temporariamente difere do contrato de ordenação do backend/AC-11. |

**Recomendação para aprovação:** alternativa A, restrita às conversas já carregadas; usar o timestamp servidor da mensagem com `max`, ordenar por `updatedAt DESC, id ASC`, manter seleção por ID e não forçar scroll/foco. Na próxima carga, a API recompõe a lista. Para conversa fora das páginas carregadas não fazer requisição adicional. Se o usuário considerar a mudança imediata de posição surpreendente, escolher B com reconsulta controlada ou rever AC-11 antes de Tasks.

**Decisão pendente:** usuário aprova reordenação imediata da lista carregada conforme a alternativa A? O prompt da especificação pede decisão explícita; este plano recomenda, mas não assume aprovação.

## Rastreabilidade FR/NFR/AC

| Requisito | AC relacionado | Componentes/mudanças previstas | Teste/evidência |
|---|---|---|---|
| FR-01 | AC-01, AC-02, AC-03 | `VoiceWebRTCService`, API service, evento persistido, histórico | HTTP success/error + fluxo de assistente completo; sem publicação antes da confirmação. |
| FR-02 | AC-05, AC-06 | `VoiceWebRTCService` captura ID; evento carrega conversa retornada/capturada | Duas conversas, alteração de seleção durante HTTP. |
| FR-03 | AC-04 | Evento + merge no histórico usando DTO `id` | Duplicar resposta/evento e retornar item via GET. |
| FR-04 | AC-07 | Ordenação no histórico | Datas iguais e IDs conforme backend. |
| FR-05 | AC-11 | Resumo em `ConversationHistoryComponent` segundo decisão aprovada | Data e ordem após confirmação. |
| FR-06 | AC-05, AC-06 | Sessão continua associada à conversa original | Trocar seleção mantendo voz ativa. |
| FR-07 | AC-03, AC-10 | Publicação pós-validação; notificação independente da sessão; estado WebRTC continua epoch-guarded | Rejeição, cancelamento, incomplete, stop e confirmação tardia. |
| FR-08 | AC-08, AC-09 | Histórico merge API/evento; manter API fonte de verdade | Reabertura, paginação, resposta antiga após evento. |
| NFR-01 | AC-01, AC-02, AC-03 | Publicar só DTO persistido | Verificar ausência até HTTP 2xx e corpo válido. |
| NFR-02 | AC-05, AC-06 | Filtrar pelo conversationId | Evento de A enquanto B selecionada. |
| NFR-03 | AC-04 | Deduplicar por ID canônico | Mesmo DTO em evento e resposta GET. |
| NFR-04 | AC-08, AC-09, AC-10 | Merge e request token; sessionEpoch só no estado de voz | Deferreds resolvidos fora de ordem. |
| NFR-05 | AC-01–AC-12 | Sem mudança server/protocolo | Revisão de diff; suites frontend/backend existentes. |
| NFR-06 | AC-12 | Subject efêmero; GET somente carga/reabertura/paginação/reconciliação explicitamente aprovada | Contagem de chamadas com timer/fake HTTP. |
| NFR-07 | AC-12 | Nenhum cache completo no serviço; subscription com teardown | Inspecionar serviço e destruir/recriar componente. |

## Decisões técnicas

- Decisões que exigem ADR: nenhuma prevista se o escopo continuar sendo comunicação em memória dentro do Angular, sem mudança nos limites arquiteturais, backend ou integração externa. Reavaliar se Tasks ampliar escopo para múltiplas abas/clientes ou novo mecanismo distribuído.
- Decisões reversíveis: nome/local do serviço de evento; se o evento contém DTO diretamente ou envelope; comparador frontend; atualização local ou consulta controlada do resumo.
- Questões em aberto: aprovação da alternativa A para reordenação imediata; confirmação de que sessão HTTP que termina após stop deve atualizar lista mesmo que componente de voz mostre erro/encerramento; política de recarga de páginas se uma inserção tocar fronteira offset. A primeira questão precisa de resposta antes de Tasks, pois altera comportamento de UI exigido por AC-11.

## Aprovação

- Plano aprovado por: Aguardando aprovação do usuário.
- Data: Não aplicável até aprovação.
- Condições: revisar a recomendação de reordenação imediata e responder à decisão pendente; manter o restante do escopo restrito à T-05.
- Autorização da próxima fase (Tasks): nenhuma até aprovação explícita deste plano.
