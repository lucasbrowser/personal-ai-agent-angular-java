# SDD-02.3 — Documentação retrospectiva T-03: Voz em tempo real

Atue como engenheiro de software sênior, arquiteto de soluções e especialista em aplicações de voz com OpenAI Realtime API, WebRTC, Java/Spring Boot e Angular.

## 1. Objetivo

Criar a documentação retrospectiva da funcionalidade T-03 — Voz em tempo real do projeto Jarvis.

A atividade é exclusivamente documental.

Reconstrua o que foi especificado, planejado, implementado e validado com base nas evidências disponíveis no repositório e no histórico Git.

Não invente requisitos, decisões, resultados de testes, datas, commits ou evidências.

Os documentos devem deixar explícito que são retrospectivos, e não especificações originais.

## 2. Leitura obrigatória

Leia antes de começar:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- Todos os quatro templates de SDD.
- Os quatro documentos de `specs/features/T-01-foundation/`.
- Os quatro documentos de `specs/features/T-02-authentication/`.
- `docs/architecture/overview.md`
- `docs/development-workflow.md`
- ADRs existentes em `docs/decisions/`
- `README.md`

Respeite as convenções existentes.

## 3. Investigação técnica

Inspecione o código, testes, configurações e histórico Git.

### 3.1 Backend Java/Spring Boot

Investigue:

- Controllers relacionados à voz.
- Serviços de criação de sessões.
- Integração com a OpenAI Realtime API.
- Configuração do modelo utilizado.
- Emissão de credenciais efêmeras.
- Autenticação exigida para criar sessões.
- Tratamento de erros.
- DTOs de entrada e saída.
- Configurações de timeout e HTTP client.
- Validação de parâmetros.
- Proteção da API key permanente.
- Separação entre credenciais permanentes e efêmeras.

Documente o endpoint de criação de sessão, incluindo método, caminho, autenticação e contrato, somente quando comprovados.

Não exponha API keys, tokens ou segredos.

### 3.2 Frontend Angular

Investigue:

- Componentes de voz.
- Serviços responsáveis pelo ciclo de vida WebRTC.
- Captura do microfone.
- Solicitação de permissões.
- Criação e configuração de RTCPeerConnection.
- Criação de data channels.
- Negociação SDP.
- Comunicação com o backend.
- Comunicação direta com a OpenAI.
- Tratamento de erros e estados da interface.
- Encerramento de sessão.
- Liberação de tracks de áudio.
- Limpeza de recursos.
- Prevenção de operações assíncronas obsoletas.

### 3.3 OpenAI Realtime API

Identifique, quando comprovado:

- Modelo utilizado.
- Voz configurada.
- Idioma e instruções de sessão.
- Endpoint de negociação.
- Formato de credencial efêmera.
- Eventos enviados e recebidos.
- Estratégia de VAD.
- Configuração de transcrição.
- Fluxo de solicitação de resposta.
- Tratamento de respostas completas e parciais.

Diferencie o comportamento do modelo e da API externa das responsabilidades implementadas pelo Jarvis.

### 3.4 Arquitetura WebRTC

Documente o fluxo real:

- Angular solicita uma sessão ao backend.
- Backend cria credencial efêmera.
- Browser recebe a credencial.
- Browser captura o microfone.
- Browser negocia SDP com o endpoint Realtime, quando comprovado.
- Browser estabelece a conexão WebRTC.
- Áudio trafega pelo canal de mídia.
- Eventos de controle e transcrição trafegam pelo Data Channel, quando comprovado.
- Encerramento e limpeza de recursos.

Não invente etapas ausentes do código.

### 3.5 Segurança

Investigue:

- Proteção da API key permanente.
- Autenticação do endpoint de criação de sessão.
- Expiração e escopo das credenciais efêmeras.
- Exposição de credenciais no browser.
- Logs e tratamento de erros.
- Permissões de microfone.
- Isolamento por usuário autenticado.
- Proteções contra sessões duplicadas ou obsoletas.

Não afirme que uma credencial é segura apenas por ser temporária; documente os limites efetivamente implementados.

## 4. Separação histórica obrigatória

A implementação de voz recebeu evoluções durante T-04.

É obrigatório separar:

### T-03 original
Identifique o que pertencia à primeira implementação de voz:

- Criação de sessão.
- Credenciais efêmeras.
- OpenAI Realtime.
- WebRTC.
- Captura e transmissão de áudio.
- Eventos e transcrição.
- Resposta falada.

### Evoluções posteriores
Identifique separadamente, quando comprovadas:

- Integração da voz com conversas persistidas.
- Associação de sessões a `conversationId`.
- Persistência de mensagens do usuário.
- Persistência de respostas do assistente.
- Controle de turnos com `create_response:false`.
- Recuperação de contexto antes de solicitar resposta.
- Correlação de eventos e idempotência.
- Controle de concorrência e `sessionEpoch`.
- Correções de ciclo de vida do microfone.
- Testes adicionais de cancelamento e concorrência.

Não atribua esses itens automaticamente à T-03 original.

Use o histórico Git para identificar commits e evolução temporal quando possível.

Classifique cada informação como:

- Implementação inicial comprovada.
- Evolução posterior comprovada.
- Estado atual comprovado.
- Não comprovado.

## 5. Documentos a criar

Crie exclusivamente:

`specs/features/T-03-realtime-voice/spec.md`

`specs/features/T-03-realtime-voice/plan.md`

`specs/features/T-03-realtime-voice/tasks.md`

`specs/features/T-03-realtime-voice/validation.md`

Utilize os templates existentes.

### spec.md

Documente:

- Contexto e problema.
- Objetivos.
- Escopo funcional.
- Escopo não funcional.
- Requisitos funcionais.
- Requisitos de segurança.
- Critérios de aceitação.
- Dependências.
- Restrições.
- Itens não comprovados.

Separe os requisitos da implementação original das evoluções posteriores.

### plan.md

Documente:

- Arquitetura geral.
- Componentes backend.
- Componentes Angular.
- Integração com OpenAI.
- Fluxo WebRTC.
- Ciclo de vida da sessão.
- Fluxo de eventos.
- Captura e transmissão de áudio.
- Segurança.
- Tratamento de falhas.
- Decisões arquiteturais.
- Evoluções posteriores.

Inclua diagramas Mermaid quando forem úteis e representarem apenas fluxos comprovados.

### tasks.md

Reconstrua as tarefas por grupos:

- Endpoint e serviço de sessão.
- Integração com OpenAI.
- Credenciais efêmeras.
- Captura de microfone.
- Configuração WebRTC.
- Negociação SDP.
- Data Channel.
- Eventos e transcrição.
- Reprodução de áudio.
- Tratamento de falhas.
- Encerramento e limpeza.
- Testes.
- Evoluções posteriores.

Para cada tarefa, registre:

- Identificador.
- Descrição.
- Situação: concluída, parcialmente comprovada ou não comprovada.
- Evidência concreta.
- Classificação histórica.

Não considere uma tarefa concluída apenas porque existe código relacionado a ela.

### validation.md

Documente:

- Estratégia de testes.
- Testes backend.
- Testes Angular.
- Testes de serviços WebRTC.
- Testes de concorrência.
- Testes de ciclo de vida.
- Evidências de execução histórica.
- Testes manuais conhecidos.
- Limitações dos mocks.
- Cenários não cobertos.
- Lacunas de segurança e validação.

Diferencie rigorosamente:

1. Teste existente no código.
2. Teste executado com resultado histórico registrado.
3. Teste cuja execução histórica não foi comprovada.
4. Validação atual não executada.
5. Validação que não pode ser comprovada.

Não declare testes aprovados apenas porque existem.

## 6. Rastreabilidade

Inclua tabelas relacionando:

- Requisito → componente → evidência.
- Tarefa → arquivo/teste/commit → situação.
- Critério de aceitação → teste → resultado comprovado.
- Implementação original → evolução posterior.

Sempre que possível, cite caminhos, classes, métodos, nomes de testes e hashes reais de commits.

Não invente referências.

## 7. Restrições obrigatórias

- Não alterar código Java.
- Não alterar código Angular.
- Não alterar migrations.
- Não alterar configurações.
- Não alterar Docker Compose.
- Não alterar templates.
- Não alterar documentação global.
- Não alterar ADRs.
- Não modificar T-01 ou T-02.
- Não iniciar T-04.
- Não ler `.env`.
- Não expor segredos ou credenciais.
- Não instalar dependências.
- Não executar testes ou builds.
- Não executar refatorações.
- Não executar commit.
- Preservar todas as alterações preexistentes.
- Preservar CRLF/LF.

Se encontrar problemas ou inconsistências, registre-os no relatório final sem corrigi-los.

## 8. Validação documental

Após criar os quatro documentos:

1. Verifique aderência aos templates.
2. Verifique consistência entre spec, plan, tasks e validation.
3. Verifique links e caminhos.
4. Verifique rastreabilidade dos requisitos.
5. Verifique a separação histórica T-03/T-04.
6. Verifique ausência de segredos.
7. Execute:

`git -c core.whitespace=cr-at-eol diff --check`

8. Execute `git status --short`.
9. Diferencie os arquivos desta etapa das alterações preexistentes.

Não execute testes ou builds da aplicação.

## 9. Relatório final obrigatório

Apresente:

1. Arquivos criados.
2. Resumo da especificação.
3. Arquitetura e fluxo WebRTC.
4. Componentes backend e frontend.
5. Requisitos reconstruídos.
6. Tarefas e classificações.
7. Evoluções posteriores identificadas.
8. Testes encontrados.
9. Evidências históricas de execução.
10. Lacunas e itens não comprovados.
11. Resultado da validação documental.
12. Confirmação de que nenhum código foi alterado.
13. Confirmação de que T-04 não foi iniciada.

Execute somente a documentação retrospectiva T-03. Ao concluir, aguarde aprovação explícita antes de iniciar T-04.