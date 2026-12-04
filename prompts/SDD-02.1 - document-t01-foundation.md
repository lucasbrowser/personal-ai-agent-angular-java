# SDD-02.1 — Documentação retrospectiva T-01: Fundação

Atue como engenheiro de software sênior, arquiteto de soluções e responsável pela documentação técnica do projeto Jarvis.

## 1. Objetivo

Criar a documentação retrospectiva da funcionalidade T-01 — Fundação, seguindo o processo Spec-Driven Development (SDD) definido no próprio repositório.

Esta atividade é exclusivamente documental.

O objetivo é reconstruir, com base nas evidências disponíveis no repositório, o que foi especificado, planejado, implementado e validado durante a etapa de fundação do Jarvis.

Não invente requisitos, decisões, tarefas, resultados de testes ou evidências.

## 2. Leitura obrigatória antes de começar

Leia integralmente:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `specs/templates/spec-template.md`
- `specs/templates/plan-template.md`
- `specs/templates/tasks-template.md`
- `specs/templates/validation-template.md`
- `docs/architecture/overview.md`
- `docs/development-workflow.md`
- `README.md`

Consulte também os ADRs existentes em `docs/decisions/`, quando relevantes.

Respeite as instruções e convenções desses documentos.

## 3. Investigação da T-01

Inspecione o repositório para identificar as evidências relacionadas à fundação do projeto.

Investigue, no mínimo:

### Backend
- Estrutura inicial do projeto Java.
- Versão do Java e Spring Boot.
- Organização de pacotes e módulos.
- Configuração da aplicação.
- Endpoint de health check, se existente.
- Configuração de acesso ao PostgreSQL.
- Integração com Flyway.
- Configuração de migrations.
- Tratamento de erros e configurações compartilhadas, se pertencentes à fundação.

### Infraestrutura
- Docker Compose.
- Serviço PostgreSQL.
- Configurações de ambiente.
- Volumes e persistência.
- Portas e health checks, se existentes.

### Frontend
- Estrutura Angular.
- Organização inicial dos módulos e componentes.
- Configurações de ambiente.
- Configuração de comunicação com backend, se pertencente à fundação.

### Qualidade
- Testes automatizados existentes relacionados à fundação.
- Configuração Maven.
- Configuração de build frontend.
- Configuração de ferramentas de qualidade, se existente.

### Documentação
- README original, histórico disponível e documentação arquitetural.
- Decisões arquiteturais que possam ser associadas à fundação.
- Evidências de evolução que permitam identificar o que realmente fazia parte da T-01.

## 4. Regras de proveniência

É fundamental distinguir três situações:

**A. Comprovado pelo estado atual do repositório**

Funcionalidade, configuração ou estrutura identificável diretamente no código ou nos arquivos de configuração.

**B. Comprovado por documentação ou histórico**

Informação registrada em documentação, commits ou outros registros disponíveis.

**C. Não comprovado**

Informação que não pode ser confirmada pelas evidências disponíveis.

Não apresente o estado atual do projeto como se fosse necessariamente o estado original da T-01.

Não atribua à T-01 funcionalidades que foram implementadas em etapas posteriores.

Quando não for possível determinar se determinado elemento já existia na T-01, registre a incerteza.

Não invente datas, autores, commits, resultados de execução ou métricas.

## 5. Documentos a criar

Crie exclusivamente:

`specs/features/T-01-foundation/spec.md`

`specs/features/T-01-foundation/plan.md`

`specs/features/T-01-foundation/tasks.md`

`specs/features/T-01-foundation/validation.md`

Utilize os templates existentes como base e respeite sua estrutura.

### spec.md

Documente:
- Contexto e problema original.
- Objetivos da fundação.
- Escopo funcional.
- Escopo não funcional.
- Requisitos funcionais e não funcionais identificáveis.
- Critérios de aceitação.
- Restrições e dependências.
- Itens não comprovados.

Não crie requisitos que não tenham fundamento nas evidências.

### plan.md

Documente:
- Arquitetura identificada.
- Tecnologias e versões comprovadas.
- Organização de diretórios.
- Componentes e responsabilidades.
- Fluxos principais.
- Integrações.
- Decisões arquiteturais.
- Riscos e limitações.

Diferencie arquitetura inicial comprovada de evolução posterior.

### tasks.md

Reconstrua as tarefas da T-01.

Organize por grupos lógicos, por exemplo:
- Estruturação do backend.
- Configuração do banco.
- Infraestrutura Docker.
- Estruturação do frontend.
- Configuração de build e testes.
- Documentação inicial.

Para cada tarefa, informe:
- Descrição.
- Situação: concluída, parcialmente comprovada ou não comprovada.
- Evidência encontrada.

Não marque uma tarefa como concluída apenas porque existe atualmente um arquivo relacionado a ela.

### validation.md

Documente:
- Estratégia de validação identificável.
- Testes encontrados.
- Configurações de build.
- Evidências de execução disponíveis.
- Critérios de aceitação verificáveis.
- Lacunas de cobertura.
- Validações que não podem ser comprovadas.

Diferencie claramente:
- Teste existente.
- Teste executado com resultado registrado.
- Teste cuja existência foi identificada, mas cuja execução histórica não foi comprovada.
- Validação não realizada ou não comprovada.

Não execute testes apenas para produzir evidência histórica. Uma execução atual, se necessária para esclarecer o estado presente, deve ser identificada como validação atual, nunca como resultado histórico da T-01.

## 6. Rastreabilidade

Sempre que possível, referencie arquivos e caminhos concretos do repositório.

Utilize tabelas para relacionar:
- Requisito → implementação → evidência.
- Tarefa → arquivo ou componente → situação.
- Critério de aceitação → forma de validação → resultado comprovado.

Evite referências genéricas como "implementado no backend".

## 7. Restrições obrigatórias

- Não modificar código Java.
- Não modificar código Angular.
- Não modificar migrations.
- Não modificar Docker Compose.
- Não alterar configurações de ambiente.
- Não alterar templates ou documentos globais do SDD.
- Não alterar ADRs.
- Não modificar documentos de outras funcionalidades.
- Não iniciar T-02, T-03 ou T-04.
- Não executar commit.
- Preservar todas as alterações preexistentes do workspace.
- Preservar CRLF/LF dos arquivos existentes.
- Não ler arquivos `.env` ou expor credenciais e segredos.
- Não instalar dependências.
- Não realizar refatorações.

Se encontrar inconsistências no código ou na documentação, registre-as no relatório final, sem corrigi-las.

## 8. Validação documental

Depois de criar os quatro documentos:

1. Verifique se todos seguem os templates.
2. Verifique consistência entre spec, plan, tasks e validation.
3. Verifique os caminhos e referências citados.
4. Verifique se requisitos e tarefas possuem evidências.
5. Identifique afirmações sem comprovação.
6. Execute:

`git -c core.whitespace=cr-at-eol diff --check`

7. Verifique `git status --short` e diferencie os quatro arquivos criados das alterações preexistentes.

Não execute testes de aplicação nesta etapa.

## 9. Relatório final obrigatório

Apresente:

1. Arquivos criados.
2. Resumo da especificação reconstruída.
3. Principais decisões arquiteturais identificadas.
4. Tarefas reconstruídas e suas classificações.
5. Testes e validações com evidências.
6. Informações que não puderam ser comprovadas.
7. Inconsistências encontradas.
8. Resultado da validação documental.
9. Confirmação de que nenhuma alteração de código foi realizada.
10. Confirmação de que T-02, T-03 e T-04 não foram iniciadas.

Não faça commit. Aguarde aprovação explícita antes de prosseguir para a próxima funcionalidade.