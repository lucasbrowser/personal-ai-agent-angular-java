# SDD-03.3 — Investigação Arquitetural READ-ONLY

## 1. Contexto

Estamos trabalhando no projeto Jarvis, um assistente pessoal com:

- Backend Java 21 e Spring Boot.
- Frontend Angular.
- PostgreSQL.
- Spring JDBC, sem JPA.
- Flyway para migrations.
- OpenAI Realtime API com WebRTC.
- Autenticação JWT e isolamento por usuário.

O projeto utiliza um processo próprio de Specification-Driven Development (SDD):

Specify → Plan → Tasks → Implement → Validate → Close.

As etapas SDD-03.1 e SDD-03.2 foram concluídas.

A auditoria SDD-03.1 identificou lacunas arquiteturais que ainda precisam ser investigadas antes de qualquer decisão de implementação.

A consolidação documental SDD-03.2 foi aprovada.

Leia obrigatoriamente:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `docs/development-workflow.md`
- `docs/architecture/overview.md`
- `docs/decisions/`
- `specs/features/T-03-realtime-voice/`
- `specs/features/T-04-conversation-memory/`

Considere também o histórico de conclusões da auditoria SDD-03.1:

1. O painel de histórico carrega mensagens ao abrir uma conversa, mas não aparenta receber atualizações dos eventos de voz enquanto permanece aberto.
2. O campo `last_used_at` existe, mas não aparenta ser atualizado pelo fluxo de seleção de contexto.
3. A migration permite `source_type='CONVERSATION_EXTRACTED'` sem exigir `source_conversation_id`.
4. O backend persiste mensagens de assistente submetidas pelo browser autenticado, sem atestado verificável da conclusão do turno pela OpenAI Realtime.
5. Existem testes automatizados, mas não há evidência histórica suficiente de execução nem comprovação de testes reais de navegador, microfone, WebRTC e OpenAI Realtime.

Esses pontos são hipóteses e constatações da auditoria anterior que deverão ser reavaliadas com base no estado atual do repositório. Não assuma que continuam necessariamente iguais.

## 2. Objetivo

Realizar uma investigação arquitetural READ-ONLY das cinco lacunas abaixo.

Para cada uma:

- Inspecionar os arquivos e fluxos relevantes.
- Identificar evidências concretas no código, SQL, testes e documentação.
- Determinar se o problema está confirmado, parcialmente confirmado ou não confirmado.
- Explicar o impacto funcional, técnico e de segurança.
- Avaliar alternativas de solução.
- Recomendar uma decisão, justificando os trade-offs.
- Indicar se será necessária uma nova especificação SDD antes de qualquer implementação.

Não modificar o projeto.

## 3. Investigação 1 — Atualização do histórico de conversas durante a voz

### Questão

O painel de histórico permanece aberto enquanto o usuário conversa com Jarvis por voz. As mensagens novas são refletidas automaticamente na interface ou o histórico fica desatualizado até uma nova consulta?

### Inspecionar

- `conversation-history.component.ts`
- HTML e CSS associados.
- Serviços Angular responsáveis por conversas e mensagens.
- Componente de voz e fluxo de eventos WebRTC.
- Serviços de estado compartilhado.
- Persistência dos turnos no backend.
- Eventos de conclusão, cancelamento, erro e retomada de conversas.
- Testes unitários e de integração existentes.

### Avaliar

1. Como uma mensagem de usuário é persistida.
2. Como uma resposta do assistente é persistida.
3. Se existe algum mecanismo de notificação entre o componente de voz e o painel de histórico.
4. Se o histórico realiza polling, recebe eventos ou depende de nova consulta.
5. Como a aplicação lida com turnos cancelados, repetidos ou incompletos.
6. Se uma atualização automática poderia introduzir duplicidade ou condições de corrida.
7. Qual comportamento seria esperado para conversas abertas e conversas selecionadas posteriormente.

### Resultado esperado

Apresentar as alternativas, como:

- Atualização por estado compartilhado no frontend.
- Eventos internos entre componentes ou serviços.
- Reconsulta controlada da API.
- Outro mecanismo já adotado pelo projeto.

Recomendar a solução de menor complexidade compatível com a arquitetura atual.

Não implementar nenhuma alternativa.

## 4. Investigação 2 — Semântica e atualização de last_used_at

### Questão

O campo `last_used_at` representa efetivamente a última utilização de uma memória? O fluxo atual de seleção de contexto deveria atualizá-lo?

### Inspecionar

- Migration que criou `long_term_memories`.
- Entidade ou record de domínio correspondente.
- Repositórios JDBC.
- Serviços de memória.
- Serviço responsável por selecionar contexto para voz.
- SQL de consulta das memórias.
- Testes existentes.
- Documentação T-04.

### Avaliar

1. Qual é a semântica pretendida para `last_used_at`.
2. Se o campo é utilizado em consultas, ordenações ou políticas de retenção.
3. Se a seleção de contexto realmente significa que uma memória foi utilizada.
4. Se selecionar uma memória e efetivamente enviá-la ao modelo são eventos distintos.
5. Se atualizar o campo em toda consulta poderia causar escritas excessivas.
6. Se atualizações concorrentes poderiam causar problemas.
7. Se a atualização deve ocorrer individualmente, em lote ou por outro mecanismo.

### Resultado esperado

Recomendar uma semântica clara para o campo e determinar se existe uma correção necessária ou apenas uma definição documental pendente.

Não alterar SQL, domínio ou repositórios.

## 5. Investigação 3 — Integridade da proveniência das memórias

### Questão

Uma memória com `source_type='CONVERSATION_EXTRACTED'` pode existir sem referência à conversa de origem?

### Inspecionar

- Migrations V1, V2 e V3.
- Schema atual de `long_term_memories`.
- Domínio e DTOs de memória.
- Repositórios JDBC.
- Serviços de criação, atualização e exclusão de memórias.
- API de memórias.
- Testes de persistência e validação.
- Documentação T-04.

### Avaliar

1. Quais valores de `source_type` existem.
2. Quais campos de proveniência são obrigatórios atualmente.
3. Se a API atual cria apenas memórias `USER_PROVIDED`.
4. Se há algum fluxo capaz de criar `CONVERSATION_EXTRACTED`.
5. Se uma memória extraída precisa obrigatoriamente de `source_conversation_id`.
6. Se a conversa referenciada precisa pertencer ao mesmo usuário da memória.
7. Se existe proteção contra referências a conversas inexistentes ou pertencentes a outro usuário.
8. Como exclusão de conversa deve afetar memórias derivadas.
9. Como preservar rastreabilidade e auditoria.

### Resultado esperado

Propor regras de integridade para cada tipo de origem.

Avaliar alternativas de constraints SQL, foreign keys e validações de domínio.

Não criar migrations nem modificar tabelas.

Não presumir que a extração automática de memórias já existe.

## 6. Investigação 4 — Fronteira de confiança entre browser, backend e OpenAI Realtime

### Questão

O backend consegue distinguir uma transcrição de assistente efetivamente produzida pela OpenAI Realtime de um texto arbitrário enviado pelo browser autenticado?

### Inspecionar

- Fluxo WebRTC.
- Componente de voz Angular.
- Tratamento de eventos do Data Channel.
- Eventos de conclusão de resposta.
- Serviço backend responsável pela persistência de turnos.
- DTOs e controllers de conversas.
- Autenticação e autorização.
- Idempotência.
- Validação de conteúdo e origem.
- Testes de segurança e integração.
- Documentação T-03 e T-04.

### Avaliar

1. Quais eventos do protocolo Realtime são utilizados pelo frontend.
2. Como o frontend identifica o início e o fim de um turno.
3. Como uma transcrição do assistente chega ao backend.
4. Quais dados enviados pelo browser são considerados confiáveis.
5. Se o backend possui evidência independente de que o turno foi concluído pela OpenAI.
6. Se a autenticação impede acesso a conversas de outros usuários.
7. Se a ausência de atestado da OpenAI permite falsificação de conteúdo dentro da própria conversa do usuário.
8. Se isso representa uma vulnerabilidade de segurança, uma limitação de integridade dos dados ou ambas.
9. Quais seriam os custos e riscos de alternativas arquiteturais.

### Avaliar alternativas

Sem presumir que qualquer uma seja obrigatória:

- Manter o fluxo atual e documentar a fronteira de confiança.
- Reforçar validações e controles de persistência.
- Fazer o backend participar mais diretamente do fluxo de eventos.
- Introduzir um protocolo de confirmação de turnos.
- Outra alternativa compatível com a arquitetura existente.

Considerar especialmente que a chave permanente da OpenAI deve permanecer no backend e que o áudio atualmente trafega diretamente entre browser e OpenAI via WebRTC.

### Resultado esperado

Apresentar:

- Modelo de confiança atual.
- Limitações reais.
- Riscos concretos.
- Alternativas e trade-offs.
- Recomendação arquitetural.

Não alterar autenticação, segurança, fluxo WebRTC ou persistência.

## 7. Investigação 5 — Estratégia de validação real da voz

### Questão

Os testes automatizados existentes são suficientes para demonstrar o funcionamento da experiência real de voz?

### Inspecionar

- Testes backend.
- Testes Angular.
- Testes de concorrência e lifecycle.
- Mocks de WebRTC.
- Mocks de Data Channel.
- Testes de microfone.
- Configuração de Testcontainers.
- Documentação T-03 e T-04.
- Scripts e instruções de execução existentes.

### Avaliar

Separar claramente:

**A. Testes automatizados**

- Unitários.
- Integração backend/PostgreSQL.
- Integração frontend com mocks.
- Concorrência e lifecycle.

**B. Testes reais de navegador**

- Permissão de microfone.
- Captura de áudio.
- Negociação SDP.
- Conectividade WebRTC.
- Data Channel.
- Recepção e reprodução de áudio.
- Transcrição.
- Cancelamento e retomada.
- Encerramento de sessão e liberação do microfone.
- Persistência dos turnos.
- Retomada de conversas.

**C. Testes operacionais**

- Falhas de rede.
- Queda de conexão.
- Expiração de credenciais efêmeras.
- Erros de quota ou indisponibilidade do provedor.
- Comportamento após recarregar a página.

### Resultado esperado

Criar uma proposta de estratégia de testes em camadas, indicando:

- O que já está coberto.
- O que está coberto apenas por mocks.
- O que não possui evidência de cobertura.
- O que deveria ser testado manualmente.
- O que poderia futuramente ser automatizado com browser real.
- Quais testes exigiriam credenciais e consumo da API OpenAI.

Não executar chamadas reais à OpenAI, não consumir créditos e não solicitar ou registrar chaves secretas.

Não declarar que testes reais foram executados sem evidência.

## 8. Classificação e recomendações

Para cada investigação, apresentar:

| Campo | Conteúdo |
|---|---|
| ID | ARQ-XX |
| Questão | Problema investigado |
| Resultado | Confirmado, parcialmente confirmado ou não confirmado |
| Evidências | Arquivos, métodos, SQL e testes |
| Impacto | Funcional, técnico, segurança ou integridade |
| Severidade | Baixa, média, alta ou crítica |
| Alternativas | Opções avaliadas |
| Recomendação | Solução preferida |
| Necessita SDD | Sim ou não |
| Dependências | Outras funcionalidades ou decisões envolvidas |

Não aumentar a severidade sem justificativa concreta.

Diferenciar fatos observados, inferências e recomendações.

## 9. Restrições obrigatórias

Esta etapa é exclusivamente READ-ONLY.

- Não modificar arquivos.
- Não criar documentos.
- Não criar ADR.
- Não criar migrations.
- Não alterar código Java, TypeScript, HTML, CSS ou SQL.
- Não alterar configurações.
- Não instalar dependências.
- Não executar comandos destrutivos.
- Não executar commits.
- Não iniciar implementação de correções.
- Não alterar arquivos preexistentes do usuário.
- Não normalizar finais de linha.
- Não executar testes que possam modificar dados ou estado do ambiente.
- Não consumir créditos ou realizar chamadas reais à OpenAI.

É permitido inspecionar arquivos, histórico Git, testes existentes e documentação.

Se alguma verificação exigir execução de aplicação, credenciais, banco de dados ou serviço externo, apenas documente o procedimento necessário e aguarde autorização.

## 10. Proteção do workspace

Antes de iniciar:

1. Ler `AGENTS.md`.
2. Executar `git status --short`.
3. Identificar as alterações preexistentes.
4. Registrar o estado inicial.
5. Não modificar arquivos durante a investigação.

Ao terminar:

1. Executar novamente `git status --short`.
2. Comparar com o estado inicial.
3. Confirmar que nenhum arquivo foi modificado, criado ou excluído pela investigação.

A auditoria anterior identificou alterações preexistentes em `frontend/` e `prompts/`. Elas devem permanecer intactas.

## 11. Relatório final

Apresentar:

1. Resumo executivo.
2. Resultado de cada uma das cinco investigações.
3. Evidências concretas, com caminhos e referências a classes, métodos, migrations e testes.
4. Classificação de cada achado.
5. Impactos e riscos.
6. Alternativas arquiteturais avaliadas.
7. Recomendação técnica para cada lacuna.
8. Dependências entre as recomendações.
9. Proposta de sequência de próximas etapas SDD.
10. Verificação de integridade do workspace.
11. Lista explícita do que não foi executado.

Se não houver evidência suficiente, registrar a limitação em vez de presumir o comportamento.

## 12. Critério de conclusão

A SDD-03.3 estará concluída quando as cinco investigações tiverem evidências, classificações, impactos e recomendações documentadas no relatório.

Não avance para a criação de specs, ADRs ou implementação.

Ao concluir, apresente o relatório e aguarde aprovação explícita do usuário.