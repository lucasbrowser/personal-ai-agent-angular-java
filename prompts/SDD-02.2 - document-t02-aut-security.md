# SDD-02.2 — Documentação retrospectiva T-02: Autenticação e Segurança

Atue como engenheiro de software sênior, arquiteto de soluções e especialista em segurança de aplicações Java/Spring Security e Angular.

## 1. Objetivo

Criar a documentação retrospectiva da funcionalidade T-02 — Autenticação e Segurança do projeto Jarvis, seguindo o processo Spec-Driven Development (SDD) definido no repositório.

A atividade é exclusivamente documental.

Reconstrua o que foi especificado, planejado, implementado e validado, utilizando evidências concretas do repositório e do histórico disponível.

Não invente requisitos, decisões, tarefas, resultados de testes, datas ou evidências.

Os documentos devem deixar explícito que são retrospectivos e não especificações originais.

## 2. Leitura obrigatória

Antes de investigar, leia:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `specs/templates/spec-template.md`
- `specs/templates/plan-template.md`
- `specs/templates/tasks-template.md`
- `specs/templates/validation-template.md`
- `specs/features/T-01-foundation/spec.md`
- `specs/features/T-01-foundation/plan.md`
- `specs/features/T-01-foundation/tasks.md`
- `specs/features/T-01-foundation/validation.md`
- `docs/architecture/overview.md`
- `docs/development-workflow.md`
- `docs/decisions/ADR-001-modular-monolith.md`
- `docs/decisions/ADR-002-cors-policy.md`

Leia também o README e a documentação de segurança existente.

## 3. Investigação da T-02

Inspecione o código atual, testes, migrations, configurações e histórico Git disponível.

Investigue os seguintes aspectos.

### 3.1 Backend — autenticação

Identifique:

- Controllers de autenticação.
- Serviços de autenticação.
- Serviços de emissão e validação de tokens.
- DTOs e modelos utilizados.
- Configurações de autenticação.
- Fluxo de login.
- Fluxo de logout.
- Fluxo de refresh.
- Endpoint de obtenção de CSRF token, caso exista.
- Tratamento de erros de autenticação.
- Estratégia de identificação do usuário autenticado.

### 3.2 JWT e access tokens

Documente, somente quando comprovado:

- Algoritmo de assinatura.
- Tempo de validade.
- Claims utilizados.
- Identificador do usuário.
- Estratégia de validação.
- Local de armazenamento no frontend.
- Forma de envio nas chamadas à API.
- Tratamento de expiração.

Não exponha chaves, segredos, tokens reais ou valores sensíveis.

### 3.3 Refresh token

Investigue:

- Formato do refresh token.
- Armazenamento no backend.
- Hash utilizado, se houver.
- Rotação.
- Revogação.
- Expiração.
- Associação com usuário e sessão.
- Tratamento de reutilização de tokens.
- Transações e concorrência.
- Comportamento no logout.

Não deduza mecanismos de segurança que não estejam comprovados no código.

### 3.4 Cookies e proteção contra ataques

Investigue:

- HttpOnly.
- Secure.
- SameSite.
- Path.
- CSRF.
- Validação de Origin.
- CORS e sua integração com Spring Security.
- Proteção contra requisições não autorizadas.
- Separação entre credenciais permanentes e tokens temporários, quando aplicável à T-02.

Diferencie configurações efetivamente implementadas de recomendações documentais.

### 3.5 Spring Security

Investigue:

- `SecurityConfig`.
- Filtros de segurança.
- Cadeia de filtros.
- Regras de autorização.
- Endpoints públicos.
- Endpoints autenticados.
- Tratamento de 401 e 403.
- Integração com o principal autenticado.
- CORS e CSRF.

Considere o ADR-002 como referência da decisão arquitetural CORS atual, mas não atribua sua documentação à implementação original da T-02.

### 3.6 Bootstrap do administrador

Investigue:

- Migrations e scripts relacionados.
- Configuração de bootstrap.
- Criação inicial do administrador.
- Proteção de credenciais.
- Comportamento em inicializações subsequentes.
- Dependências de variáveis de ambiente.

Não leia arquivos `.env` e não exponha credenciais.

### 3.7 Frontend Angular

Investigue:

- AuthService.
- Interceptors.
- Guards.
- Rotas públicas e protegidas.
- Armazenamento do access token.
- Uso de `withCredentials`.
- Fluxo de refresh.
- Tratamento de expiração.
- Logout.
- Inicialização da autenticação após recarregar a página.
- Testes dos serviços e componentes de autenticação.

### 3.8 Testes e qualidade

Identifique:

- Testes unitários do backend.
- Testes de integração.
- Testes de segurança.
- Testes Angular.
- Testes de cookies e refresh.
- Testes de isolamento e autorização.
- Testes de CSRF e Origin.
- Configuração Testcontainers, se utilizada.

Não execute testes nesta etapa.

## 4. Reconstrução histórica

Esta seção é obrigatória.

O projeto recebeu evoluções após a implementação inicial da autenticação.

Portanto:

1. Utilize o histórico Git disponível para identificar commits relacionados à T-02.
2. Identifique, se possível, o primeiro estado funcional da autenticação.
3. Compare a implementação inicial com o estado atual.
4. Identifique melhorias posteriores.
5. Não atribua melhorias posteriores ao escopo inicial sem evidência.
6. Não invente a sequência cronológica quando não for possível comprová-la.

Classifique as informações como:

- **Implementação inicial comprovada:** presente no snapshot histórico identificado.
- **Evolução posterior comprovada:** introduzida em commit posterior identificável.
- **Estado atual comprovado:** presente no código atual, mas sem histórico suficiente para determinar quando foi introduzida.
- **Não comprovado:** sem evidência suficiente.

Se o histórico Git não estiver disponível ou não permitir reconstrução confiável, declare isso expressamente.

## 5. Documentos a criar

Crie exclusivamente:

`specs/features/T-02-authentication/spec.md`

`specs/features/T-02-authentication/plan.md`

`specs/features/T-02-authentication/tasks.md`

`specs/features/T-02-authentication/validation.md`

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
- Restrições e dependências.
- Aspectos não comprovados.

Diferencie requisitos originais de capacidades adicionadas posteriormente.

### plan.md

Documente:

- Arquitetura de autenticação.
- Componentes backend.
- Componentes frontend.
- Fluxos de login, refresh e logout.
- Fluxo de CSRF, quando aplicável.
- Estratégia de tokens.
- Cookies e proteção de sessão.
- Regras de autorização.
- Persistência e migrations.
- Integrações.
- Decisões arquiteturais.
- Evoluções posteriores identificadas.

Inclua diagramas Mermaid quando ajudarem a representar fluxos, mas não invente etapas.

### tasks.md

Reconstrua as tarefas por grupos lógicos:

- Modelo e persistência de autenticação.
- Emissão e validação de JWT.
- Refresh token.
- Segurança HTTP e cookies.
- Configuração Spring Security.
- Bootstrap do administrador.
- Integração Angular.
- Testes e documentação.

Para cada tarefa, registre:

- Identificador.
- Descrição.
- Situação.
- Evidência concreta.
- Classificação histórica.

Use as situações:

- Concluída.
- Parcialmente comprovada.
- Não comprovada.

Não confunda existência de código com execução ou validação histórica.

### validation.md

Documente:

- Estratégia de testes.
- Testes encontrados.
- Cobertura identificada.
- Cenários de autenticação e autorização.
- Cenários de refresh e revogação.
- Cenários de CSRF e Origin.
- Cenários de cookies.
- Cenários de segurança.
- Evidências de execução histórica.
- Lacunas e riscos.
- Validações não comprovadas.

Diferencie rigorosamente:

1. Teste existente no código.
2. Teste executado com resultado histórico registrado.
3. Teste cuja execução histórica não foi comprovada.
4. Validação atual não executada.
5. Validação que não pode ser comprovada.

Não declare testes aprovados apenas porque existem.

## 6. Rastreabilidade obrigatória

Crie tabelas relacionando:

- Requisito → componente → evidência.
- Tarefa → arquivo/teste/commit → situação.
- Critério de aceitação → teste → resultado comprovado.

Quando possível, inclua:

- Caminho do arquivo.
- Classe ou método.
- Nome do teste.
- Hash do commit.
- Referência à migration.

Não invente referências.

## 7. Restrições obrigatórias

- Não alterar código Java.
- Não alterar código Angular.
- Não alterar migrations.
- Não alterar Docker Compose.
- Não alterar configurações.
- Não alterar templates.
- Não alterar documentação global.
- Não alterar ADRs.
- Não modificar T-01.
- Não iniciar T-03 ou T-04.
- Não ler `.env`.
- Não expor segredos ou credenciais.
- Não instalar dependências.
- Não executar testes ou builds.
- Não realizar refatorações.
- Não executar commit.
- Preservar todas as alterações preexistentes.
- Preservar finais de linha CRLF/LF.

Se encontrar problemas ou inconsistências, registre-os no relatório final sem corrigi-los.

## 8. Validação documental

Após criar os quatro documentos:

1. Verifique a aderência aos templates.
2. Verifique a consistência entre os quatro documentos.
3. Verifique os caminhos e referências citados.
4. Verifique a rastreabilidade dos requisitos.
5. Verifique se melhorias posteriores foram corretamente classificadas.
6. Verifique se não há segredos ou credenciais.
7. Execute:

`git -c core.whitespace=cr-at-eol diff --check`

8. Execute `git status --short`.
9. Separe os arquivos desta tarefa das alterações preexistentes.

Não execute testes de aplicação.

## 9. Relatório final obrigatório

Apresente:

1. Arquivos criados.
2. Resumo da especificação.
3. Arquitetura de autenticação identificada.
4. Fluxos documentados.
5. Requisitos reconstruídos.
6. Tarefas e respectivas classificações.
7. Evoluções posteriores identificadas.
8. Testes encontrados.
9. Evidências históricas de execução.
10. Lacunas e itens não comprovados.
11. Resultado da validação documental.
12. Confirmação de que nenhum código foi alterado.
13. Confirmação de que T-03 e T-04 não foram iniciadas.

**Execute somente a documentação retrospectiva T-02. Ao concluir, aguarde aprovação explícita antes de iniciar T-03.**