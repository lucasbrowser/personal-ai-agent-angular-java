# SDD-03.2 — Consolidação e correção da documentação

## Contexto

Estamos trabalhando no projeto Jarvis, um assistente pessoal com backend Java/Spring Boot, frontend Angular e PostgreSQL.

O projeto adota um fluxo próprio de Specification-Driven Development (SDD), com as etapas:

Specify → Plan → Tasks → Implement → Validate → Close.

A auditoria READ-ONLY SDD-03.1 foi concluída e aprovada. Ela identificou problemas de consistência documental e recomendações para consolidar a documentação das funcionalidades retrospectivas T-01 a T-04.

Considere como referências principais:

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `docs/development-workflow.md`
- `docs/architecture/overview.md`
- `docs/decisions/`
- `specs/features/T-01-foundation/`
- `specs/features/T-02-authentication/`
- `specs/features/T-03-realtime-voice/`
- `specs/features/T-04-conversation-memory/`
- Relatório da auditoria SDD-03.1 apresentado pelo usuário.

Antes de modificar qualquer arquivo, leia as instruções do projeto e examine o estado atual do Git.

## Objetivo

Consolidar a documentação SDD existente, corrigindo inconsistências de rastreabilidade e atualizando os índices, sem modificar o comportamento do sistema.

## Escopo autorizado

### 1. Atualizar README.md e specs/README.md

Corrigir informações que ainda indiquem que T-01 a T-04 não estão documentadas.

O índice `specs/README.md` deverá apresentar uma visão consolidada das funcionalidades documentadas.

Para cada funcionalidade, informar:

- Identificador.
- Nome.
- Status documental.
- Status da validação da implementação.
- Link para `spec.md`.
- Link para `plan.md`.
- Link para `tasks.md`.
- Link para `validation.md`.

Distinguir claramente:

- Documentação retrospectiva concluída.
- Implementação existente.
- Validação documental.
- Evidência de execução de testes.

Não declarar testes executados quando houver apenas arquivos de teste ou registros sem evidência de execução.

### 2. Corrigir rastreabilidade dos critérios de aceitação

Revisar os documentos:

- `specs/features/T-01-foundation/validation.md`
- `specs/features/T-02-authentication/validation.md`
- `specs/features/T-03-realtime-voice/validation.md`
- `specs/features/T-04-conversation-memory/validation.md`

A fonte de verdade para os identificadores e significados dos critérios de aceitação é o respectivo `spec.md`.

Regras obrigatórias:

1. Preservar os identificadores e significados dos critérios definidos em cada `spec.md`.
2. Fazer com que a seção de validação utilize os mesmos identificadores e significados.
3. Relacionar cada critério de aceitação à evidência disponível.
4. Identificar testes existentes, mas sem evidência de execução histórica, como não comprovados quanto à execução.
5. Não transformar existência de teste em evidência de teste aprovado.
6. Não excluir critérios de aceitação apenas porque não existe evidência suficiente.
7. Critérios adicionais identificados durante a validação deverão receber identificadores novos, sem reutilizar IDs existentes.
8. Se houver divergência entre um critério e sua evidência, registrar a limitação explicitamente.

Atenção especial ao T-04: a auditoria identificou nove critérios na validação contra oito na especificação, além de identificadores reutilizados com significados diferentes.

### 3. Melhorar o template de tarefas

Atualizar:

`specs/templates/tasks-template.md`

Incluir orientação para que cada tarefa tenha referências rastreáveis aos requisitos funcionais ou não funcionais e aos critérios de aceitação relacionados.

A estrutura deve permanecer simples e proporcional ao tamanho do projeto.

Não criar burocracia desnecessária nem exigir uma matriz de rastreabilidade separada para todas as funcionalidades.

### 4. Melhorar o índice e as referências entre funcionalidades

No índice de funcionalidades, incluir referências cruzadas quando uma funcionalidade depender de outra ou ampliar seu comportamento.

Exemplos:

- T-03: integração inicial de voz.
- T-04: persistência de conversas, mensagens e memória, além da evolução da integração de voz.

Manter a distinção entre escopo original e evoluções posteriores.

Não reescrever o histórico para fazer parecer que funcionalidades posteriores já existiam nas versões iniciais.

### 5. Atualizar referências arquiteturais e ADRs

Revisar:

- `docs/architecture/overview.md`
- `docs/decisions/ADR-001-modular-monolith.md`
- `docs/decisions/ADR-002-cors-policy.md`
- `specs/README.md`

Quando pertinente, adicionar links entre as decisões arquiteturais e as funcionalidades documentadas.

Verificar se os links relativos estão corretos.

Não criar ADR novo nesta etapa. A necessidade de um ADR específico para a fronteira de confiança entre browser e OpenAI Realtime deverá permanecer como recomendação futura, caso ainda faça sentido.

## Restrições obrigatórias

1. Não modificar código Java, TypeScript, HTML, CSS ou SQL.
2. Não modificar migrations.
3. Não alterar configurações de segurança, autenticação, CORS ou infraestrutura.
4. Não implementar melhorias funcionais identificadas na auditoria.
5. Não criar catálogo independente de APIs, ADRs ou riscos.
6. Não criar documento independente de status do projeto.
7. Não excluir documentos existentes.
8. Não sobrescrever alterações preexistentes do usuário.
9. Não executar `git reset`, `git checkout`, `git clean` ou comandos destrutivos.
10. Não realizar commit.
11. Não normalizar finais de linha. Preservar CRLF nos arquivos que já utilizam esse formato.
12. Não incluir alterações preexistentes de `frontend/` e `prompts/` na consolidação.
13. Não presumir que testes foram executados apenas porque existem arquivos de teste.
14. Não alterar o escopo histórico das funcionalidades T-01 a T-04.

## Procedimento de execução

### Etapa A — Diagnóstico

Antes de editar:

- Ler `AGENTS.md`.
- Verificar `git status --short`.
- Identificar alterações preexistentes.
- Ler os documentos envolvidos.
- Comparar cada `validation.md` com seu respectivo `spec.md`.
- Identificar os arquivos que realmente precisam de alteração.

Se encontrar alterações preexistentes nos arquivos que fazem parte do escopo, não as sobrescrever. Interromper e apresentar o conflito antes de editar.

### Etapa B — Execução documental

Realizar as cinco entregas autorizadas, mantendo a estrutura e o padrão de escrita já utilizados no projeto.

Priorizar alterações pequenas, objetivas e coerentes.

### Etapa C — Verificação

Após as alterações:

- Verificar todos os links relativos dos documentos modificados.
- Verificar se todos os IDs de critérios de aceitação correspondem aos respectivos `spec.md`.
- Verificar se critérios adicionais têm IDs exclusivos.
- Verificar se o índice apresenta corretamente T-01 a T-04.
- Verificar se as referências entre funcionalidades e ADRs estão corretas.
- Verificar se o template de tarefas contém orientações de rastreabilidade.
- Executar `git -c core.whitespace=cr-at-eol diff --check`.
- Inspecionar `git diff --stat` e `git diff`.

Não executar build ou testes de aplicação, pois a etapa é exclusivamente documental.

### Etapa D — Relatório final

Apresentar um relatório com:

1. Arquivos criados, modificados ou excluídos.
2. Resumo das cinco entregas.
3. IDs de critérios corrigidos em cada funcionalidade.
4. Situação dos links relativos.
5. Resultado das verificações de diff.
6. Confirmação de que nenhum código-fonte, migration ou configuração funcional foi alterado.
7. Confirmação de que nenhuma alteração preexistente foi sobrescrita.
8. Resultado final do `git status --short`.
9. Pendências identificadas que ficaram fora do escopo.
10. Sugestão de mensagem Conventional Commit, sem executar o commit.

## Critério de conclusão

A SDD-03.2 estará concluída quando:

- README e índice refletirem corretamente a documentação T-01 a T-04.
- Os IDs e significados dos critérios de aceitação estiverem consistentes entre especificações e validações.
- O template de tarefas orientar a rastreabilidade.
- As referências arquiteturais estiverem atualizadas.
- Os links relativos estiverem válidos.
- As alterações forem exclusivamente documentais.
- O relatório final demonstrar as verificações realizadas.

**Importante:** execute somente a SDD-03.2. Não avance para investigação de lacunas arquiteturais nem implementação de correções. Ao concluir, aguarde aprovação explícita para a próxima etapa.