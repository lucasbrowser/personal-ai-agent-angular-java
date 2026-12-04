# SDD-04 — Histórico Reativo de Conversas
## Etapa 1: Specify

### 1. Contexto do projeto

Projeto: Jarvis — Personal AI Agent.

Repositório:
`C:\Users\lucas\OneDrive\Documentos\Github\personal-ai-agent-angular-java`

Stack:
- Backend: Java 21, Spring Boot.
- Frontend: Angular.
- Banco: PostgreSQL.
- Persistência: Spring JDBC.
- Voz: OpenAI Realtime API via WebRTC.
- Comunicação frontend/backend: REST API.

O projeto utiliza um processo próprio de Specification-Driven Development:

Specify → Plan → Tasks → Implement → Validate → Close.

A etapa SDD-03.3 foi concluída e aprovada. Ela confirmou a seguinte lacuna arquitetural:

O painel de histórico consulta a API ao carregar ou selecionar uma conversa, mas não recebe automaticamente as mensagens de voz recém-persistidas enquanto permanece aberto.

As transcrições são apresentadas inicialmente no componente de voz, por meio de estado local. O histórico não acompanha essas atualizações.

A investigação recomendou um estado compartilhado mínimo, alimentado somente por confirmações do backend, com filtragem por `conversationId` e deduplicação por ID da mensagem.

### 2. Objetivo da especificação

Definir o comportamento esperado para que o histórico de conversas seja atualizado automaticamente quando novas mensagens forem persistidas durante uma sessão de voz.

A especificação deverá garantir:

- Consistência entre o painel de histórico e as mensagens persistidas.
- Atualização somente após confirmação do backend.
- Isolamento entre conversas.
- Ausência de mensagens duplicadas.
- Comportamento correto durante troca de conversa.
- Compatibilidade com o fluxo atual de voz e persistência.
- Tratamento adequado de cancelamentos, falhas e respostas incompletas.

### 3. Leitura obrigatória antes de especificar

Leia:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `docs/development-workflow.md`
- `docs/architecture/overview.md`
- `specs/features/T-03-realtime-voice/spec.md`
- `specs/features/T-03-realtime-voice/plan.md`
- `specs/features/T-03-realtime-voice/tasks.md`
- `specs/features/T-03-realtime-voice/validation.md`
- `specs/features/T-04-conversation-memory/spec.md`
- `specs/features/T-04-conversation-memory/plan.md`
- `specs/features/T-04-conversation-memory/tasks.md`
- `specs/features/T-04-conversation-memory/validation.md`

Inspecione também o código atual, especialmente:

Frontend:
- `conversation-history.component.ts`
- Template e estilos do histórico.
- `VoiceAssistantComponent`
- `VoiceWebRTCService`
- `VoiceEventsService`
- Serviços de conversas e mensagens.
- Modelos e interfaces de mensagens.
- Testes relacionados ao histórico e à voz.

Backend:
- Controllers de conversas e mensagens.
- Serviços responsáveis pela persistência de turnos.
- DTOs e modelos de resposta.
- Regras de idempotência.
- Ordenação e paginação das mensagens.

Não presuma que os nomes ou caminhos citados permanecem inalterados. Localize os arquivos reais.

### 4. Requisitos funcionais a especificar

Investigue e especifique os seguintes requisitos.

#### FR-01 — Atualização de mensagens após persistência

Quando uma mensagem de usuário ou assistente for persistida com sucesso pelo backend, o histórico aberto deverá receber a atualização correspondente sem exigir que o usuário selecione novamente a conversa.

A confirmação HTTP do backend deve ser a referência para publicar a mensagem no estado compartilhado.

Uma transcrição apresentada localmente antes da persistência não deverá ser considerada mensagem histórica confirmada.

#### FR-02 — Isolamento por conversa

Cada mensagem deverá ser associada ao `conversationId` correto.

Uma mensagem de uma sessão de voz não poderá aparecer em outra conversa, mesmo quando o usuário trocar a conversa selecionada enquanto a sessão de voz continuar ativa.

Investigue como a conversa é capturada no início da sessão e como essa associação é preservada até a confirmação da persistência.

#### FR-03 — Deduplicação

A mesma mensagem não poderá aparecer duas vezes no histórico.

Investigue os identificadores existentes no backend e nos modelos Angular.

Priorize a identidade persistida da mensagem, e não apenas texto ou horário.

A solução deverá considerar:
- Repetição de eventos.
- Retentativas HTTP.
- Respostas de persistência repetidas.
- Mensagens já carregadas pela API.
- Atualizações recebidas enquanto uma consulta de histórico está em andamento.

Não introduza novos identificadores sem justificar a necessidade.

#### FR-04 — Atualização da conversa ativa

Quando o usuário estiver visualizando uma conversa que recebe uma nova mensagem confirmada, a lista de mensagens deverá ser atualizada.

A mensagem deverá respeitar a ordenação já adotada pelo backend.

Investigue como o projeto determina a ordem das mensagens, incluindo desempate quando houver timestamps iguais.

#### FR-05 — Atualização da lista de conversas

Investigue se a lista de conversas apresenta informações como última mensagem, data de atualização ou ordenação por atividade.

Se essas informações existirem, especifique como devem refletir uma nova mensagem persistida.

Não invente campos ou comportamentos que não existem no produto atual.

#### FR-06 — Troca de conversa durante uma sessão de voz

Quando o usuário selecionar outra conversa durante uma sessão de voz:

- A sessão de voz deverá continuar associada à conversa original, conforme o comportamento atual.
- Mensagens confirmadas deverão atualizar a conversa de origem.
- A conversa atualmente selecionada não deverá receber mensagens de outra sessão.
- O usuário deverá conseguir visualizar a conversa atual sem misturar os históricos.

Verifique o comportamento atual antes de formalizar o requisito.

#### FR-07 — Falhas e cancelamentos

Mensagens não confirmadas pelo backend não deverão ser apresentadas como persistidas no histórico.

Especifique o comportamento para:
- Falha HTTP.
- Cancelamento de turno.
- Resposta incompleta.
- Falha na persistência.
- Desconexão durante um turno.
- Retentativa de persistência.

Preserve as regras existentes de cancelamento, idempotência e lifecycle da voz.

#### FR-08 — Sincronização após consulta ou reabertura

Quando o histórico for carregado novamente ou uma conversa for selecionada, a API deverá continuar sendo a fonte de verdade.

A atualização reativa não poderá comprometer:
- Paginação.
- Seleção de conversa.
- Ordenação.
- Carregamento inicial.
- Retomada de conversas.

Investigue como evitar que uma resposta HTTP antiga sobrescreva mensagens mais recentes já recebidas pelo estado compartilhado.

### 5. Requisitos não funcionais

Avalie e especifique, quando aplicável:

- NFR-01 — Consistência: histórico e persistência devem representar as mesmas mensagens confirmadas.
- NFR-02 — Isolamento: mensagens não podem ser misturadas entre conversas.
- NFR-03 — Idempotência: atualizações repetidas não devem gerar duplicidade.
- NFR-04 — Concorrência: consultas e atualizações assíncronas não podem sobrescrever indevidamente dados mais recentes.
- NFR-05 — Compatibilidade: preservar o fluxo atual de WebRTC e as APIs existentes sempre que possível.
- NFR-06 — Desempenho: evitar polling contínuo ou consultas desnecessárias.
- NFR-07 — Manutenibilidade: preferir uma solução simples, coerente com os serviços e padrões Angular existentes.

Ajuste ou descarte requisitos que não sejam sustentados pelo código ou pela necessidade funcional.

### 6. Diretrizes arquiteturais

A recomendação inicial da auditoria é:

- Estado compartilhado mínimo para mensagens confirmadas.
- Atualização alimentada pelos resultados das chamadas ao backend.
- Associação explícita ao `conversationId`.
- Deduplicação por ID persistido.
- API como fonte de verdade.
- Sem polling contínuo.

Avalie essa recomendação contra a arquitetura atual.

Considere pelo menos estas alternativas:

1. Estado compartilhado por serviço Angular.
2. Eventos internos dedicados entre componentes e serviços.
3. Reconsulta controlada da API após confirmação.
4. Outra solução, caso os padrões existentes indiquem uma alternativa mais adequada.

Escolha uma abordagem preferencial e justifique.

Não transforme a especificação em uma decisão prematura de implementação. Registre dúvidas e dependências quando a inspeção não for suficiente.

### 7. Escopo negativo

Esta funcionalidade não deverá:

- Modificar o protocolo WebRTC.
- Alterar a integração com a OpenAI.
- Alterar autenticação ou autorização.
- Modificar migrations ou tabelas.
- Introduzir WebSocket ou infraestrutura de mensageria sem necessidade demonstrada.
- Introduzir polling contínuo.
- Implementar extração automática de memórias.
- Modificar a semântica de `last_used_at`.
- Alterar a política de proveniência das memórias.
- Alterar a forma como o backend valida a propriedade das conversas.
- Fazer refatorações não relacionadas.

Se alguma dessas mudanças parecer necessária, registre como dependência ou proposta futura, sem incluí-la automaticamente no escopo.

### 8. Critérios de aceitação

Crie critérios de aceitação identificados como `AC-01`, `AC-02` e assim sucessivamente.

Cada critério deverá ser:

- Objetivo.
- Verificável.
- Relacionado a um requisito funcional ou não funcional.
- Independente de detalhes desnecessários de implementação.

Os critérios deverão cobrir, no mínimo:

1. Mensagem de usuário confirmada.
2. Mensagem de assistente confirmada.
3. Ausência de atualização histórica antes da confirmação.
4. Deduplicação.
5. Isolamento entre conversas.
6. Troca de conversa durante voz.
7. Ordenação das mensagens.
8. Paginação e recarga do histórico.
9. Concorrência entre consulta e atualização.
10. Falhas e cancelamentos.
11. Atualização da lista de conversas, caso aplicável.

Não declare como aceito um comportamento que não possa ser verificado.

### 9. Cenários de uso

Documente cenários representativos, incluindo:

- Usuário conversa por voz enquanto visualiza o histórico da mesma conversa.
- Usuário envia uma mensagem e a persistência é confirmada.
- Assistente responde e a persistência é confirmada.
- Usuário troca a conversa selecionada enquanto a sessão de voz permanece ativa.
- Uma mensagem é recebida duas vezes.
- A consulta de histórico termina depois de uma atualização mais recente.
- O backend rejeita a persistência.
- O usuário reabre uma conversa após encerrar a sessão de voz.

Utilize Given/When/Then quando isso facilitar a compreensão.

### 10. Estrutura dos artefatos

Criar somente:

`specs/features/T-05-reactive-conversation-history/spec.md`

Não criar nesta etapa:
- `plan.md`
- `tasks.md`
- `validation.md`
- ADR
- Código
- Testes
- Migrations

Atualize `specs/README.md` apenas se as convenções atuais exigirem registrar uma feature em fase de especificação. Se atualizar, indicar claramente que T-05 está em Specify, ainda não aprovada e não implementada.

Não atualizar README raiz ou documentação arquitetural nesta fase, salvo se houver exigência explícita das convenções do projeto.

### 11. Proteção do workspace

Antes de qualquer alteração:

1. Leia `AGENTS.md`.
2. Execute `git status --short`.
3. Identifique alterações preexistentes.
4. Verifique se a pasta ou arquivo T-05 já existe.
5. Não sobrescreva arquivos existentes.
6. Se o arquivo de destino já existir ou houver conflito com alterações do usuário, interrompa e apresente o problema.

Há alterações preexistentes em `frontend/` e `prompts/`, que devem ser preservadas.

Preserve CRLF nos arquivos que já utilizam esse formato.

Não execute comandos destrutivos.

### 12. Verificação final

Após criar a especificação:

- Verifique se todos os requisitos têm critérios de aceitação relacionados.
- Verifique se todos os critérios são testáveis.
- Verifique se o escopo negativo está claro.
- Verifique se a solução recomendada é compatível com a arquitetura inspecionada.
- Verifique links relativos.
- Execute `git -c core.whitespace=cr-at-eol diff --check`.
- Inspecione `git diff`.
- Confirme que nenhum código, teste, migration ou configuração funcional foi alterado.

Não executar build ou testes da aplicação.

### 13. Relatório final

Apresente:

1. Resumo da especificação.
2. Arquivos criados ou modificados.
3. Requisitos funcionais e não funcionais definidos.
4. Critérios de aceitação criados.
5. Alternativas arquiteturais avaliadas.
6. Solução recomendada e justificativa.
7. Dúvidas ou decisões pendentes.
8. Resultado das verificações.
9. Estado final do Git.
10. Confirmação de que não houve implementação.
11. Sugestão de commit Conventional Commits, sem executá-lo.

### 14. Critério de conclusão

A etapa Specify estará concluída quando `spec.md` estiver criado, coerente com o código atual, com requisitos e critérios verificáveis e sem decisões importantes escondidas.

**Não avance para Plan, Tasks ou Implement.**

Ao concluir, apresente o relatório e aguarde aprovação explícita do usuário.