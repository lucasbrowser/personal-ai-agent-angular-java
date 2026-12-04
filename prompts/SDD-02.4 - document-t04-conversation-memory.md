# SDD-02.4 — Documentação retrospectiva T-04: Conversas e Memória

Atue como engenheiro de software sênior, arquiteto de soluções e especialista em persistência Java, PostgreSQL, Spring JDBC, Angular, integração de contexto e aplicações conversacionais com IA.

## 1. Objetivo

Criar a documentação retrospectiva da funcionalidade T-04 — Conversas e Memória do projeto Jarvis, seguindo o processo Spec-Driven Development definido no repositório.

Esta atividade é exclusivamente documental.

Reconstrua o escopo, a arquitetura, as tarefas, as decisões, as implementações e as validações com base no código, nos testes, nas migrations, na documentação e no histórico Git.

Não invente requisitos, decisões, resultados de testes, datas, commits ou evidências.

Deixe explícito que os documentos são retrospectivos e não especificações originais.

## 2. Leitura obrigatória

Leia:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- Os quatro templates de SDD.
- Os quatro documentos de T-01.
- Os quatro documentos de T-02.
- Os quatro documentos de T-03.
- `docs/architecture/overview.md`
- `docs/development-workflow.md`
- ADRs existentes em `docs/decisions/`
- `README.md`

Respeite as convenções documentais existentes.

## 3. Investigação histórica obrigatória

Antes de escrever, investigue o histórico Git.

Identifique os commits relacionados à T-04 e suas subdivisões.

Procure evidências de:

- Criação das tabelas de conversas, mensagens e memórias.
- Implementação dos repositórios JDBC.
- Criação das APIs de conversas e mensagens.
- Criação das APIs de memórias.
- Integração de contexto com voz.
- Persistência das respostas do assistente.
- Histórico e retomada de conversas.
- Correções de concorrência.
- Testes de ciclo de vida WebRTC.
- Correção de vazamento do microfone após cancelamento.

Para cada etapa, registre:
- Hash real do commit, se disponível.
- Alterações introduzidas.
- Arquivos envolvidos.
- Evidência histórica.
- Incertezas.

Não invente uma cronologia quando os commits não permitirem determiná-la.

Diferencie funcionalidades efetivamente implementadas de tarefas apenas descritas em prompts.

## 4. Investigação técnica

### 4.1 Persistência e modelo de dados

Inspecione:

- Migrations Flyway.
- Tabelas `conversations`, `conversation_messages` e `long_term_memories`.
- Chaves primárias e estrangeiras.
- Índices.
- Restrições.
- Tipos de dados.
- Campos de auditoria.
- Relacionamentos.
- Estratégias de exclusão e desvinculação.
- Isolamento por usuário.
- Controle de versão e status de memória.

Documente o modelo real, sem presumir campos ou comportamentos.

### 4.2 Backend — arquitetura JDBC

Investigue:

- Entidades ou records.
- DTOs.
- Repositórios JDBC.
- Services.
- Controllers.
- Validações.
- Paginação e ordenação.
- Transações.
- Tratamento de exceções.
- Regras de autorização.
- Identificação do usuário autenticado.

Confirme que a persistência utiliza Spring JDBC e não JPA, se isso continuar comprovado.

### 4.3 APIs de conversas e mensagens

Investigue os endpoints existentes.

Identifique:
- Método HTTP.
- Caminho.
- Autenticação.
- Contrato de entrada e saída.
- Paginação.
- Limites.
- Validações.
- Comportamento de duplicidade.
- Exclusão de conversas.
- Isolamento entre usuários.

Documente os endpoints somente quando confirmados no código.

### 4.4 APIs de memórias

Investigue:

- Criação.
- Consulta.
- Atualização.
- Exclusão.
- Status ACTIVE/INACTIVE.
- Origem da memória.
- Confidence.
- Associação com conversa, quando existente.
- Regras de propriedade.
- Campos que podem ou não ser modificados pelo usuário.
- Recuperação de memórias.

Diferencie memória de longo prazo de histórico de mensagens.

Verifique se a extração automática de memórias existe. Não a presuma.

### 4.5 Integração com voz e contexto

Investigue:

- Endpoint de voice turns.
- Associação da sessão Realtime à conversa.
- Persistência da transcrição final do usuário.
- Recuperação de contexto.
- Preparação da resposta.
- Evento `response.create`.
- Uso de `create_response:false`.
- Persistência da resposta final do assistente.
- Correlação de eventos.
- Idempotência.
- Tratamento de mensagens parciais.
- Tratamento de respostas canceladas ou incompletas.

Diferencie as responsabilidades do backend, Angular e OpenAI.

### 4.6 Histórico e retomada no Angular

Investigue:

- Lista de conversas.
- Seleção de conversa.
- Paginação.
- Carregamento de mensagens.
- Estados de loading, erro e vazio.
- Armazenamento do ID selecionado.
- Validação da conversa selecionada após recarga.
- Retomada de conversa após F5.
- Criação de nova conversa.
- Associação de sessão de voz à conversa ativa.
- Sincronização do estado entre serviços e componentes.
- Proteção contra respostas assíncronas obsoletas.

### 4.7 Concorrência e ciclo de vida

Investigue:

- `sessionEpoch`.
- Cancelamento de operações assíncronas.
- Corridas entre `start()` e `stop()`.
- Captura de microfone.
- Liberação de tracks.
- Encerramento de RTCPeerConnection.
- Fechamento do Data Channel.
- Limpeza de recursos.
- Proteção da sessão nova contra operações antigas.
- Testes A/B da issue de vazamento do microfone.

Não afirme que um problema foi corrigido apenas pela existência de código. Relacione a implementação ao teste correspondente.

### 4.8 Testes e qualidade

Investigue:

- Testes unitários dos serviços.
- Testes de integração dos repositórios.
- Testcontainers.
- Testes dos controllers.
- Testes de segurança e isolamento.
- Testes de idempotência.
- Testes de integração de voz.
- Testes Angular.
- Testes de concorrência.
- Testes de ciclo de vida.
- Testes de regressão do microfone.

Registre nomes reais dos testes e caminhos dos arquivos.

## 5. Separação histórica obrigatória

A T-04 evoluiu em várias subdivisões.

Investigue e classifique separadamente:

**T-04.1 — Persistência**
- Estrutura de dados.
- Migrations.
- Repositórios JDBC.
- Testes de integração.

**T-04.2.1 — APIs de conversas**
- CRUD de conversas.
- Mensagens.
- Paginação.
- Idempotência.
- Isolamento por usuário.

**T-04.2.2 — APIs de memórias**
- CRUD de memórias.
- Status.
- Origem.
- Confiança.
- Propriedade e isolamento.

**T-04.4 — Integração de contexto**
- Turnos de voz.
- Persistência de mensagens.
- Recuperação de contexto.
- Respostas do assistente.

**T-04.4.3 — Histórico e retomada**
- Lista.
- Seleção.
- Restauração após F5.
- Retomada de sessão.

**T-04.4.3.2.3 e T-04.4.3.2.4 — Concorrência e microfone**
- Testes de operações assíncronas.
- Cancelamento.
- Liberação tardia de streams.
- Integridade da sessão nova.

Esses identificadores são referências de investigação, não autorização para presumir que cada fase teve uma spec formal independente.

Se o histórico revelar uma organização diferente, registre a estrutura realmente comprovada.

Classifique as informações como:
- Implementação inicial comprovada.
- Evolução posterior comprovada.
- Estado atual comprovado.
- Não comprovado.

## 6. Documentos a criar

Crie exclusivamente:

`specs/features/T-04-conversation-memory/spec.md`

`specs/features/T-04-conversation-memory/plan.md`

`specs/features/T-04-conversation-memory/tasks.md`

`specs/features/T-04-conversation-memory/validation.md`

Utilize os templates existentes.

### spec.md

Documente:
- Contexto.
- Objetivos.
- Escopo funcional.
- Requisitos funcionais.
- Requisitos não funcionais.
- Requisitos de segurança.
- Critérios de aceitação.
- Dependências.
- Restrições.
- Itens não comprovados.

Separe as funcionalidades por evolução histórica.

### plan.md

Documente:
- Arquitetura de persistência.
- Modelo de dados.
- Camadas backend.
- APIs.
- Fluxo de mensagens.
- Fluxo de memória.
- Integração de contexto.
- Integração com voz.
- Arquitetura Angular do histórico.
- Estratégia de concorrência.
- Decisões arquiteturais.
- Limitações.

Inclua diagramas Mermaid quando forem úteis e comprovados.

### tasks.md

Reconstrua as tarefas em grupos correspondentes às subdivisões identificadas.

Para cada tarefa, informe:
- Identificador.
- Descrição.
- Situação: concluída, parcialmente comprovada ou não comprovada.
- Evidência concreta.
- Commit associado, quando identificado.
- Classificação histórica.

Não marque uma tarefa como concluída somente porque existe um arquivo relacionado.

### validation.md

Documente:
- Estratégia de validação.
- Testes encontrados.
- Testes de persistência.
- Testes de APIs.
- Testes de autorização e isolamento.
- Testes de idempotência.
- Testes de contexto.
- Testes de histórico e retomada.
- Testes de concorrência.
- Testes de microfone.
- Evidências de execução histórica.
- Lacunas de cobertura.
- Riscos e limitações.

Diferencie rigorosamente:
1. Teste existente no código.
2. Teste executado com resultado histórico registrado.
3. Teste cuja execução histórica não foi comprovada.
4. Validação atual não executada.
5. Validação não comprovada.

Não declare testes aprovados apenas porque existem.

## 7. Rastreabilidade obrigatória

Inclua tabelas:

- Requisito → componente → evidência.
- Tarefa → arquivo/teste/commit → situação.
- Critério de aceitação → teste → resultado comprovado.
- Evolução → commit → mudança introduzida.

Use hashes reais e referências concretas.

Não invente referências.

## 8. Restrições obrigatórias

- Não alterar código Java.
- Não alterar código Angular.
- Não alterar migrations.
- Não alterar Docker Compose.
- Não alterar configurações.
- Não alterar templates.
- Não alterar documentação global.
- Não alterar ADRs.
- Não modificar T-01, T-02 ou T-03.
- Não ler `.env`.
- Não expor segredos ou credenciais.
- Não instalar dependências.
- Não executar testes ou builds.
- Não executar refatorações.
- Não executar commit.
- Preservar todas as alterações preexistentes.
- Preservar CRLF/LF.

Se encontrar inconsistências, registre-as no relatório final sem corrigi-las.

## 9. Validação documental

Após criar os quatro documentos:

1. Verifique aderência aos templates.
2. Verifique consistência entre os quatro documentos.
3. Verifique links e caminhos.
4. Verifique rastreabilidade.
5. Verifique a cronologia das subdivisões.
6. Verifique ausência de segredos.
7. Execute:

`git -c core.whitespace=cr-at-eol diff --check`

8. Execute `git status --short`.
9. Separe os arquivos desta etapa das alterações preexistentes.

Não execute testes de aplicação.

## 10. Relatório final obrigatório

Apresente:

1. Arquivos criados.
2. Resumo da especificação.
3. Modelo de dados.
4. Arquitetura backend e frontend.
5. APIs identificadas.
6. Fluxos de conversas e memórias.
7. Integração com voz e contexto.
8. Evoluções históricas e commits.
9. Tarefas e classificações.
10. Testes encontrados.
11. Evidências históricas de execução.
12. Lacunas e itens não comprovados.
13. Resultado da validação documental.
14. Confirmação de que nenhum código foi alterado.
15. Confirmação de que nenhuma outra funcionalidade foi modificada.

Execute somente a documentação retrospectiva T-04. Ao concluir, aguarde aprovação explícita antes de realizar qualquer trabalho adicional.