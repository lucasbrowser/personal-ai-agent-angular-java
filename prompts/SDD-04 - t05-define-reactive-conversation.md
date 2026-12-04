# SDD-04 — T-05 Histórico Reativo de Conversas
## Etapa 2: Plan

### 1. Contexto

Projeto: Jarvis — Personal AI Agent.

Repositório:
`C:\Users\lucas\OneDrive\Documentos\Github\personal-ai-agent-angular-java`

Stack:
- Java 21.
- Spring Boot.
- Angular.
- PostgreSQL.
- Spring JDBC.
- Flyway.
- OpenAI Realtime API via WebRTC.

O projeto utiliza o processo SDD próprio:

Specify → Plan → Tasks → Implement → Validate → Close.

A etapa Specify da T-05 foi concluída e aprovada.

A especificação oficial é:

`specs/features/T-05-reactive-conversation-history/spec.md`

Ela define:
- 8 requisitos funcionais.
- 7 requisitos não funcionais.
- 12 critérios de aceitação.
- Cenários de uso e teste.
- Recomendação inicial de um fluxo Angular tipado de mensagens persistidas.
- Backend como fonte de verdade.
- Deduplicação pelo ID persistido.
- Isolamento por conversationId.

### 2. Objetivo

Criar o planejamento técnico da T-05, demonstrando como implementar os requisitos da especificação na arquitetura atual do Jarvis.

O planejamento deverá ser suficientemente detalhado para permitir uma futura etapa Tasks, mas não deverá antecipar decisões sem evidência.

### 3. Leitura obrigatória

Leia integralmente:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `docs/development-workflow.md`
- `docs/architecture/overview.md`
- `specs/features/T-05-reactive-conversation-history/spec.md`
- `specs/features/T-03-realtime-voice/`
- `specs/features/T-04-conversation-memory/`

Inspecione também os arquivos atuais do frontend e backend envolvidos no fluxo.

Não presuma que os caminhos descritos na especificação continuam iguais. Confirme os caminhos reais.

### 4. Análise da arquitetura atual

Mapeie o fluxo completo de uma mensagem:

1. Evento recebido pela sessão de voz.
2. Processamento pelo VoiceEventsService.
3. Tratamento pelo VoiceWebRTCService.
4. Envio da solicitação ao backend.
5. Validação e persistência pelo backend.
6. Retorno da resposta HTTP.
7. Publicação do resultado confirmado no estado compartilhado.
8. Atualização do painel de histórico.

Diferencie o fluxo de mensagens do usuário e do assistente quando necessário.

Para cada etapa, identifique:
- Componente ou serviço responsável.
- Método envolvido.
- Dados de entrada.
- Dados de saída.
- Identificadores utilizados.
- Tratamento de erros.
- Dependências.

Identifique também como o histórico carrega mensagens, pagina, seleciona conversas e ordena resultados.

### 5. Decisão arquitetural principal

Avalie as alternativas da especificação:

1. Estado compartilhado por serviço Angular.
2. Eventos internos dedicados.
3. Reconsulta controlada da API após confirmação.
4. Outras alternativas justificadas.

A recomendação inicial é um fluxo Angular tipado de mensagens persistidas, publicado após confirmação do backend e reconciliado pelo ID da mensagem.

Avalie se a arquitetura atual permite implementar essa solução com o menor número possível de alterações.

Não introduza:
- WebSocket.
- Polling contínuo.
- Infraestrutura de mensageria.
- Bibliotecas externas.
- Novos mecanismos de persistência.

Só proponha alguma dessas tecnologias se houver necessidade concreta demonstrada, justificando os custos e impactos.

### 6. Projeto do estado compartilhado

Defina a responsabilidade do serviço ou mecanismo que compartilhará mensagens confirmadas.

Especifique:

- Estrutura do evento ou modelo tipado.
- Identificador da mensagem.
- conversationId.
- Dados necessários para atualização.
- Origem da mensagem, conforme o modelo atual.
- Política de publicação.
- Política de deduplicação.
- Política de retenção do estado.
- Comportamento quando não houver componente de histórico aberto.

Avalie se é necessário compartilhar apenas eventos de novas mensagens ou também o estado consolidado da conversa.

Evite manter dois estados independentes que possam divergir.

A API deverá continuar como fonte de verdade para carregamento inicial, paginação e reabertura.

### 7. Concorrência e consistência

Detalhe como tratar:

- Mensagem confirmada enquanto o histórico está sendo carregado.
- Consulta antiga concluída após uma nova mensagem persistida.
- Duas mensagens confirmadas em sequência rápida.
- Repetição de resposta HTTP ou evento interno.
- Troca de conversa durante uma sessão de voz.
- Mensagem confirmada após `stop()`.
- Resposta de uma sessão anterior após uma nova sessão ser iniciada.
- Paginação com novas mensagens.
- Ordenação por `createdAt` e ID.

Considere os mecanismos existentes de controle de operações assíncronas e lifecycle, incluindo `sessionEpoch`, caso ainda aplicável.

Não introduza novos mecanismos de concorrência sem demonstrar a necessidade.

### 8. Atualização da lista de conversas

A especificação deixou uma questão em aberto:

A lista de conversas deve atualizar imediatamente sua data e posição após uma nova mensagem?

Investigue a implementação atual e responda:

1. Quais campos são exibidos na lista?
2. Existe `updatedAt`, última mensagem ou outro indicador de atividade?
3. A API já retorna esses dados?
4. A ordenação é feita pelo backend ou frontend?
5. É possível atualizar os dados com a resposta HTTP já recebida?
6. Seria necessária uma nova consulta?
7. Como evitar que uma conversa mude de posição de maneira inesperada enquanto o usuário a utiliza?

Apresente pelo menos duas alternativas e suas consequências.

Recomende um comportamento padrão, mas registre explicitamente a decisão pendente para aprovação do usuário.

Não amplie o contrato da API sem justificativa.

### 9. Estratégia de testes

Defina a estratégia de testes por camada.

#### Frontend

Considerar:
- Publicação após confirmação HTTP.
- Não publicação em falha.
- Deduplicação por ID.
- Isolamento por conversationId.
- Atualização da conversa aberta.
- Troca de conversa durante voz.
- Consulta concorrente com atualização.
- Paginação.
- Resposta tardia após stop().
- Sessão anterior versus sessão atual.

Identifique os testes existentes que podem ser ampliados.

#### Backend

Avalie se a funcionalidade exige mudanças no backend.

Não propor alterações desnecessárias se os endpoints atuais já retornarem os dados necessários.

#### Integração

Defina como demonstrar que o fluxo completo de persistência e atualização funciona, sem exigir chamadas reais à OpenAI.

Não executar testes nesta etapa.

### 10. Segurança e isolamento

O plano deverá preservar:

- Autorização por usuário.
- Propriedade das conversas.
- Isolamento entre conversationIds.
- Validações existentes do backend.
- Idempotência da persistência.

O estado compartilhado no Angular não deverá permitir que mensagens de uma conversa sejam exibidas em outra.

Não alterar autenticação ou autorização.

### 11. Mapeamento de rastreabilidade

Incluir uma matriz relacionando:

- FR/NFR da especificação.
- AC correspondente.
- Componentes ou serviços envolvidos.
- Mudanças previstas.
- Testes necessários.

Todos os requisitos e critérios de aceitação da especificação deverão aparecer no planejamento.

Não inventar novos requisitos.

Se algum requisito não exigir mudança de código, explicar como será atendido pela arquitetura existente.

### 12. Riscos e decisões pendentes

Registrar:

- Riscos técnicos.
- Condições de concorrência.
- Dependências entre frontend e backend.
- Impactos sobre funcionalidades T-03 e T-04.
- Decisões que precisam de aprovação antes de Tasks.

Dar atenção especial à atualização da lista de conversas.

### 13. Artefatos autorizados

Criar somente:

`specs/features/T-05-reactive-conversation-history/plan.md`

Não criar:
- `tasks.md`
- `validation.md`
- ADR.
- Código.
- Testes.
- Migrations.

Não modificar a especificação aprovada, exceto se encontrar erro material. Nesse caso, interromper e relatar a divergência antes de alterar a fonte de requisitos.

Não atualizar índices ou documentação global nesta etapa.

### 14. Proteção do workspace

Antes de editar:

1. Ler AGENTS.md.
2. Executar `git status --short`.
3. Identificar alterações preexistentes.
4. Confirmar que `plan.md` ainda não existe.
5. Não sobrescrever arquivos.
6. Se houver conflito, interromper e informar.

Preservar as alterações existentes em `frontend/` e `prompts/`.

Preservar CRLF nos arquivos que já utilizam esse formato.

Não executar comandos destrutivos.

### 15. Verificações finais

Após criar `plan.md`:

- Conferir o mapeamento de todos os FR/NFR e AC.
- Conferir a compatibilidade com a especificação aprovada.
- Conferir os caminhos e nomes dos componentes.
- Verificar links relativos.
- Executar `git -c core.whitespace=cr-at-eol diff --check`.
- Inspecionar `git diff`.
- Confirmar que somente `plan.md` foi criado ou modificado por esta etapa.

Não executar build ou testes da aplicação.

### 16. Relatório final

Apresentar:

1. Resumo do plano.
2. Arquivos criados ou modificados.
3. Fluxo arquitetural proposto.
4. Alternativas avaliadas.
5. Decisão sobre estado compartilhado.
6. Tratamento de concorrência.
7. Decisão recomendada para a lista de conversas.
8. Matriz FR/NFR/AC.
9. Estratégia de testes.
10. Riscos e decisões pendentes.
11. Verificações executadas.
12. Estado final do Git.
13. Confirmação de que não houve implementação.
14. Sugestão de commit Conventional Commits, sem executá-lo.

### 17. Critério de conclusão

A etapa Plan estará concluída quando o plano apresentar uma arquitetura implementável, rastreável à especificação e compatível com o projeto atual.

Não avance para Tasks ou Implement.

Apresente o relatório final e aguarde aprovação explícita do usuário.