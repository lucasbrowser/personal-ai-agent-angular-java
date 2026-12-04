# SPEC-T-05 — Histórico reativo de conversas

## Identificação e status

- ID: T-05
- Status: Aguardando aprovação
- Tipo: nova funcionalidade
- Responsável: Não definido.
- Data e revisão: 2026-12-04; primeira versão da especificação.
- Proveniência das informações: comportamento atual confirmado em código e testes; requisitos futuros são propostas para revisão.

> Esta especificação está na fase Specify. Não representa aprovação, plano técnico, autorização para implementação ou evidência de execução de testes.

## Contexto e problema

O painel de histórico consulta conversas e mensagens pela API quando é criado ou quando uma conversa é selecionada. Enquanto fica aberto, ele não recebe as mensagens persistidas por uma sessão de voz. O componente de voz apresenta sua própria transcrição em estado local, separado da lista histórica.

As mensagens são persistidas pelo backend antes de serem publicadas como transcrição confirmada na UI de voz. O turno do usuário usa `POST /api/v1/conversations/{id}/voice-turns`; a resposta final do assistente usa `POST /api/v1/conversations/{id}/assistant-transcripts`. Ambos retornam a mensagem persistida com identidade e timestamp do servidor. A sessão captura a conversa selecionada ao iniciar; a seleção posterior não deve mudar o destino das gravações daquela sessão.

Evidências do estado atual:

- [ConversationHistoryComponent](../../../frontend/src/app/conversations/conversation-history.component.ts): carrega páginas por HTTP em `loadInitial`, `openConversation` e `loadMoreMessages`; não assina eventos de voz.
- [HomeComponent](../../../frontend/src/app/home.component.ts): exibe o histórico e passa a seleção atual ao componente de voz.
- [VoiceWebRTCService](../../../frontend/src/app/voice/voice-webrtc.service.ts): captura o ID selecionado em `start`; prepara turnos e persiste respostas usando a conversa da sessão; publica a transcrição local após validar a resposta do backend.
- [VoiceEventsService](../../../frontend/src/app/voice/voice-events.service.ts): correlaciona eventos Realtime e só promove transcript do assistente quando `response.done` informa `completed`. Isso é controle cliente, não atestado criptográfico do provedor.
- [VoiceConversationService](../../../frontend/src/app/voice/voice-conversation.service.ts): consulta páginas e valida respostas das APIs de persistência; os retries usam a mesma chave externa.
- [ConversationController](../../../backend/src/main/java/com/jarvis/ai/conversation/controller/ConversationController.java): expõe os endpoints existentes e deriva o proprietário do principal JWT.
- [ConversationMessageRepository](../../../backend/src/main/java/com/jarvis/ai/conversation/repository/ConversationMessageRepository.java): ordena mensagens por `created_at, id`, usa inserção idempotente pela chave externa e atualiza atividade da conversa após nova inserção.
- [ConversationRepository](../../../backend/src/main/java/com/jarvis/ai/conversation/repository/ConversationRepository.java): ordena conversas por `updated_at DESC, id`.
- [Testes do histórico](../../../frontend/src/app/conversations/conversation-history.component.spec.ts) e [testes WebRTC](../../../frontend/src/app/voice/voice-webrtc.service.spec.ts): cobrem carregamento, seleção, cancelamento e confirmação de persistência, mas não a atualização do painel aberto após uma mensagem confirmada.

Há uma condição assíncrona relevante: se uma solicitação de persistência termina depois de `stop()` ou depois do início de outra sessão, a checagem de época evita que a tentativa antiga altere o estado de voz. No código atual, essa checagem também pode descartar a publicação local mesmo quando o backend confirmou a gravação. A solução especificada deve separar a notificação de uma mensagem persistida do estado transitório de uma sessão.

## Objetivos

- Refletir no histórico aberto as mensagens confirmadas pelo backend, sem exigir nova seleção ou polling contínuo.
- Manter cada mensagem na conversa capturada pela sessão que a originou.
- Preservar identidade, ordem, paginação e seleção do histórico.
- Evitar duplicatas em eventos, respostas repetidas, retries e consultas simultâneas.
- Manter as APIs, autenticação e ciclo WebRTC existentes.

## Fora de escopo

- Modificar protocolo WebRTC, conexão OpenAI, eventos Realtime ou autenticação.
- Alterar APIs, persistência, autorização ou schema do backend.
- Introduzir WebSocket, polling contínuo, mensageria ou infraestrutura adicional.
- Implementar memória automática, alterar `last_used_at` ou regras de proveniência.
- Fazer com que uma mensagem não confirmada pelo backend apareça como persistida.
- Refatorar componentes ou serviços sem relação direta com a atualização do histórico.

## Usuários e cenários

| Usuário/ator | Cenário | Resultado esperado |
|---|---|---|
| Usuário autenticado | Conversa por voz enquanto visualiza a conversa da sessão | Cada mensagem aparece no histórico após confirmação do backend. |
| Usuário autenticado | Troca a seleção enquanto a sessão de voz continua ativa | A sessão mantém a conversa original; novas mensagens aparecem apenas nessa conversa. |
| Usuário autenticado | Recebe uma resposta HTTP repetida ou carrega novamente o histórico | Cada identidade persistida aparece uma única vez. |
| Usuário autenticado | Reabre uma conversa após encerrar a voz | A API carrega o histórico persistido, independente dos eventos transitórios da sessão anterior. |

## Estado atual do sistema

- Comportamento confirmado: o histórico carrega mensagens sob demanda pela API; o backend retorna mensagens com ID, conversa, papel, conteúdo, origem, chave externa e `createdAt`.
- Comportamento confirmado: mensagens do usuário são publicadas na transcrição de voz depois da resposta válida de `/voice-turns`. Transcrições do assistente são publicadas depois do status `completed` observado pelo cliente e da confirmação de `/assistant-transcripts`.
- Comportamento confirmado: a mensagem é vinculada ao `conversationId` passado pela tentativa de voz. A seleção usada no início é capturada; mudar a seleção da Home não altera a sessão ativa.
- Comportamento confirmado: mensagens seguem `created_at ASC, id ASC`; o ID persistido desempata timestamps iguais. A lista de conversas apresenta `updatedAt` e segue `updated_at DESC, id`.
- Lacuna confirmada: o painel de histórico não recebe notificações das gravações bem-sucedidas enquanto permanece aberto.
- Lacuna confirmada: testes de componente cobrem consultas e seleção, e testes de voz cobrem persistência simulada; não foi identificado teste que integre confirmação de voz com atualização do histórico aberto.
- Limite de confiança: o backend fixa papel/origem e autoriza pelo JWT, mas não consegue provar criptograficamente que o texto enviado pelo browser veio da OpenAI ou que o evento `response.done` ocorreu.

## Requisitos funcionais

| ID | Requisito | Proveniência | Prioridade |
|---|---|---|---|
| FR-01 | Publicar uma mensagem para o histórico somente depois que a API retornar uma resposta válida confirmando a persistência. Deltas e transcrições locais pendentes não são mensagens históricas confirmadas. | Confirmado no contrato atual; proposta para integração do histórico | Alta |
| FR-02 | Toda mensagem publicada deve manter o `conversationId` capturado na sessão que enviou a gravação, independentemente da seleção atual. | Confirmado no fluxo atual; requisito de integração | Alta |
| FR-03 | Deduplicar por ID persistido da mensagem. A chave externa permanece útil para idempotência no backend, mas não substitui a identidade persistida para renderização. | Confirmado no contrato atual; proposta para estado de UI | Alta |
| FR-04 | Inserir ou reconciliar mensagens da conversa selecionada na ordem `createdAt` crescente e ID persistido crescente para desempate, conforme a ordem do backend. | Confirmado no SQL; proposta para reconciliação da UI | Alta |
| FR-05 | Refletir na lista a atividade da conversa após gravação confirmada, preservando os campos e a ordenação já fornecidos pela API (`updatedAt` e `updated_at DESC, id`). Não criar campos de produto novos. | Confirmado no contrato atual; comportamento reativo proposto | Média |
| FR-06 | Se a seleção mudar durante a voz, a sessão mantém a conversa de origem; as mensagens confirmadas atualizam somente essa conversa. A seleção atual pode continuar sendo visualizada sem mistura de conteúdo. | Confirmado no fluxo atual; requisito de integração | Alta |
| FR-07 | Falhas de persistência, rejeições HTTP, cancelamentos ou respostas Realtime incompletas não são apresentadas como mensagens persistidas. Uma persistência já iniciada que venha a ser confirmada depois do encerramento continua identificada pela conversa capturada e pode atualizar o histórico, sem alterar o estado de sessão nova. | Confirmado no comportamento de voz; proposta para notificação de confirmação tardia | Alta |
| FR-08 | Ao carregar ou reabrir uma conversa, a API continua sendo a fonte de verdade. Respostas HTTP concorrentes devem ser reconciliadas por ID e não podem apagar confirmação mais recente já recebida; paginação e seleção continuam válidas. | Confirmado no contrato atual; proposta de concorrência | Alta |

## Requisitos não funcionais

| ID | Requisito mensurável/verificável | Proveniência | Método de validação |
|---|---|---|---|
| NFR-01 | O histórico exibe somente mensagens cuja persistência tenha sido confirmada pelo backend ou que tenham sido recuperadas pela API. | Proposta | Testes Angular com respostas HTTP controladas e eventos de voz. |
| NFR-02 | Uma mensagem confirmada para uma conversa não aparece no histórico de outra conversa. | Proposta, alinhada ao isolamento existente | Teste com duas conversas e troca de seleção durante sessão. |
| NFR-03 | Repetir a mesma confirmação ou receber a mesma mensagem também pela API resulta em uma única linha, comparada por ID persistido. | Proposta | Testes de duplicidade entre stream e página HTTP. |
| NFR-04 | Respostas assíncronas obsoletas não sobrescrevem mensagens confirmadas mais recentes nem seleção atual. | Proposta, alinhada ao controle de geração já existente | Teste determinístico com promises/observables resolvidos fora de ordem. |
| NFR-05 | Nenhum endpoint, payload persistente, regra de autorização ou fluxo WebRTC é alterado por esta funcionalidade. | Proposta de compatibilidade | Revisão de diff e testes de regressão existentes. |
| NFR-06 | A atualização reativa não usa polling contínuo nem faz reconsultas por delta de mensagem sem necessidade demonstrada. | Proposta | Revisão da solução e verificação de chamadas HTTP nos testes. |
| NFR-07 | Ao destruir o histórico, sua assinatura é removida; o serviço compartilhado não retém a coleção completa de mensagens da conversa. | Proposta | Teste de ciclo de vida/subscrição e inspeção do estado mantido pelo serviço. |

## Segurança e privacidade

- Identidade, autenticação e autorização: permanecem no backend; chamadas usam a autenticação existente. A UI não fornece `userId` nem propriedade.
- Isolamento e propriedade dos dados: o evento de UI deve incluir o `conversationId` da persistência confirmada/capturada; consumidor compara com a conversa apropriada. Não usar seleção corrente como fonte para reatribuir mensagens.
- Dados sensíveis, retenção e logs: mensagens são conteúdo pessoal já mostrado no histórico; o mecanismo não deve duplicá-las em storage persistente ou logs. Estado em memória deve acompanhar o ciclo de vida da tela.
- Entradas e integrações externas: respostas devem passar pela validação existente do serviço HTTP; evento Realtime cru não deve alimentar o histórico confirmado.
- Ameaças ou limites de confiança: confirmação de persistência prova que o backend gravou o texto sob a conta autorizada, não que a OpenAI o produziu. A UI não deve comunicar atestação de origem.

## Contratos e integrações

- APIs/eventos/formatos envolvidos: `POST /api/v1/conversations/{id}/voice-turns`, `POST /api/v1/conversations/{id}/assistant-transcripts`, `GET /api/v1/conversations/{id}/messages` e `GET /api/v1/conversations`.
- Identidade disponível: `ConversationMessageResponse.id`, `conversationId`, `role`, `content`, `source`, `externalEventId` e `createdAt`; no voice-turn, a mensagem persistida vem em `persistedMessage`.
- Compatibilidade necessária: manter shape e limites existentes; a proposta é comunicação interna no Angular após resposta validada, não alteração do contrato HTTP.
- Sistemas externos e falhas esperadas: a API pode falhar ou retornar após encerramento da sessão. A falha não publica; resposta tardia confirmada deve poder atualizar histórico da conversa original sem reativar ou alterar a sessão encerrada.

## Alternativas arquiteturais

| Alternativa | Vantagens | Custos e riscos | Avaliação |
|---|---|---|---|
| Serviço Angular compartilhado com evento de mensagem persistida | Fluxo explícito, filtra por conversa, permite consumidores desacoplados e publica o DTO confirmado. | Exige delimitar claramente evento de confirmação e tratar assinaturas/estado efêmero. | Preferida se mantiver somente os dados necessários e não acumular mensagens no singleton. |
| Canal interno dedicado entre WebRTC e histórico | Simples se já houver um barramento apropriado; evita polling. | Acopla a comunicação aos serviços de voz e pode transformar eventos locais em API implícita sem identidade de conversa clara. | Alternativa aceitável se o contrato for tipado e centrado em mensagem persistida. |
| Reconsultar API após cada confirmação | API permanece fonte única de verdade; implementação conceitualmente simples. | Consulta extra por mensagem, disputa com seleção/paginação e ainda exige proteger contra resposta antiga que substitui estado novo. | Não preferida para cada mensagem; consulta controlada pode servir para reconciliar lista/resumo da conversa. |
| Polling ou mensageria externa | Pode propagar mudanças entre múltiplos clientes/instâncias. | Desnecessário para atualização da tela pelo próprio fluxo; mais tráfego ou infraestrutura e escopo maior. | Fora do escopo. |

### Abordagem recomendada

Usar um fluxo Angular tipado de **mensagem persistida**, publicado somente pelos caminhos que validaram a resposta do backend, contendo o DTO retornado e o `conversationId` associado à gravação. O histórico aberto consome esse fluxo, filtra pela conversa e reconcilia por ID. Eventos de confirmação não devem depender de a sessão WebRTC ainda estar ativa; por outro lado, a confirmação tardia não pode alterar estado, recursos ou callbacks de uma tentativa antiga. Ao reabrir ou carregar outra página, os dados continuam vindo da API e são mesclados sem remover confirmações recebidas durante a consulta.

O mecanismo pode ser um novo serviço compartilhado enxuto ou uma extensão tipada de serviço existente; decidir isso pertence à fase Plan após revisão. A lista de conversas pode atualizar `updatedAt`/ordem com o timestamp confirmado, já que a persistência atual atualiza a atividade da conversa com o mesmo instante da mensagem, ou usar uma reconsulta controlada se isso for necessário para manter os dados canônicos. Essa escolha não altera o contrato da API.

## Critérios de aceitação

| ID | Dado / quando / então | Evidência verificável |
|---|---|---|
| AC-01 | Dado um turno de usuário cuja API retorna uma mensagem persistida válida, quando a confirmação chega, então o histórico aberto da conversa de origem exibe a mensagem uma vez. | Teste de integração Angular entre persistência simulada e componente de histórico. |
| AC-02 | Dada resposta Realtime `completed` com transcrição final, quando a API confirma a resposta do assistente, então o histórico exibe o DTO persistido uma vez. | Teste cobrindo `VoiceEventsService`, confirmação HTTP e consumidor do histórico. |
| AC-03 | Dada transcrição/delta sem confirmação HTTP, resposta incompleta/cancelada ou falha de persistência, então nenhuma mensagem é acrescentada ao histórico confirmado. | Testes negativos para eventos pendentes, cancelamento, status incompleto e HTTP rejeitado. |
| AC-04 | Dada repetição de evento, retry ou retorno da mesma mensagem por uma consulta API, então a mensagem aparece uma vez usando seu ID persistido para deduplicação. | Testes que entregam a mesma identidade via mais de uma origem. |
| AC-05 | Dadas duas conversas, quando uma mensagem é confirmada para uma delas, então ela não aparece na outra conversa selecionada. | Teste com IDs de conversa distintos e confirmação direcionada. |
| AC-06 | Dada uma sessão iniciada na conversa A, quando o usuário seleciona B e a sessão confirma uma mensagem, então a mensagem permanece vinculada a A e B não recebe seu conteúdo. | Teste troca seleção durante sessão e valida conversa capturada. |
| AC-07 | Dadas mensagens com timestamps iguais, quando o histórico reconcilia uma confirmação, então a ordem resultante respeita `createdAt` e o desempate pelo ID conforme o backend. | Teste com timestamps idênticos e IDs ordenáveis. |
| AC-08 | Dada paginação ativa ou reabertura, quando a API devolve páginas e mensagens confirmadas chegam durante a consulta, então nenhuma confirmação é apagada ou duplicada e o controle de paginação permanece coerente. | Testes de carregamento concorrente, mais páginas e seleção alterada. |
| AC-09 | Dada consulta HTTP iniciada antes de uma confirmação, quando a consulta termina depois dela, então a resposta antiga não substitui a mensagem confirmada nem altera a seleção vigente. | Teste controlado de resolução assíncrona fora de ordem. |
| AC-10 | Dado cancelamento, resposta incompleta, erro de rede ou erro HTTP, então conteúdo não confirmado não entra no histórico; se uma gravação iniciada for confirmada tardiamente, ela aparece apenas na conversa capturada sem reativar a sessão encerrada. | Testes de erro/cancelamento e confirmação tardia após `stop()`/nova sessão. |
| AC-11 | Dada mensagem confirmada em uma conversa listada, quando o painel de histórico permanece aberto, então data de atividade e posição da conversa refletem a atividade usando campos e ordenação existentes, sem novo campo de produto. | Teste do resumo da conversa e da ordem `updatedAt DESC, id`, ou validação de reconsulta controlada. |
| AC-12 | Dado que o componente de histórico seja destruído e criado novamente, então não há polling contínuo nem acúmulo de assinaturas/eventos antigos; a nova instância recupera o estado persistido pela API. | Teste de lifecycle/contagem de chamadas e revisão de teardown do stream. |

## Cenários de teste

- Unitários: publicar somente DTOs confirmados; filtro por conversa; deduplicação pelo ID; ordenação pelo par `createdAt, id`; descarte de evento inválido.
- Integração Angular: turno de usuário e resposta de assistente confirmados chegam ao histórico; combinação de stream com listagem/paginação; consulta atrasada; seleção trocada; confirmação após encerramento da sessão.
- Backend: não são propostas mudanças nos endpoints ou na persistência. Testes atuais permanecem regressões do contrato e isolamento.
- Interface/fluxo manual: manter o histórico visível, iniciar voz, verificar cada mensagem após confirmação, trocar conversa durante sessão e conferir lista/data de atividade; reabrir a conversa após parar a voz.
- Segurança, concorrência e falhas: erro HTTP; status cancelado/incompleto; retry estável; duas conversas; confirmação repetida; resposta HTTP antiga; confirmação após `stop()` e após sessão nova. Usar mocks Angular; não afirmar validação real de browser/OpenAI.

## Dependências e restrições

- Dependências confirmadas: Angular signals/RxJS, `ConversationHistoryComponent`, `VoiceWebRTCService`, `VoiceConversationService`, `VoiceEventsService` e DTOs atuais de persistência.
- Restrições técnicas/operacionais: API continua sendo fonte de verdade para carga inicial e reabertura; nenhum polling contínuo; preservar `sessionEpoch` para estado da sessão e limpeza dos recursos WebRTC.
- Compatibilidade de dados: nenhuma mudança em PostgreSQL, migrations ou formato armazenado.
- Fora da dependência funcional: resolução da fronteira de confiança browser/OpenAI e decisão sobre `last_used_at`/proveniência das memórias.

## Hipóteses e questões em aberto

| Item | Tipo | Como confirmar | Estado |
|---|---|---|---|
| O histórico deve atualizar o resumo/ordem da lista imediatamente ou basta atualizar mensagens e refletir atividade na próxima consulta? | Pergunta de produto | Aprovação do comportamento proposto em FR-05/AC-11. | Pendente. |
| Deve-se criar um serviço compartilhado dedicado ou ampliar um serviço Angular existente? | Decisão de desenho | Comparar dependências e lifecycle na fase Plan; manter como proposta, não decisão de implementação. | Pendente. |
| Se a consulta de mensagens vier de snapshot anterior, qual política exata manterá paginação enquanto eventos novos são mesclados? | Questão técnica | Plano e testes de paginação/consulta concorrente. | Pendente para Plan. |
| A confirmação HTTP tardia após `stop()` deve ser mostrada no histórico mesmo que a UI local de voz tenha encerrado? | Requisito proposto | Revisão de FR-07 e AC-10. | Proposta explícita nesta especificação; aguardando aprovação. |
| Há requisito de múltiplas abas ou clientes atualizarem simultaneamente? | Pergunta de escopo | Confirmar necessidade; o mecanismo proposto cobre o cliente que recebe a confirmação, não difusão remota. | Não requerido nesta etapa. |

## Aprovação

- Escopo aprovado por: Aguardando aprovação do usuário.
- Data: Não aplicável até aprovação.
- Decisões/condições: documento preparado na fase Specify; nenhum plano, tarefa ou implementação está autorizado por sua criação.
- A próxima fase autorizada é somente: Plan, após aprovação explícita desta especificação.
