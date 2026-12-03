# Spec-Driven Development do Jarvis

Este diretório contém a constituição e os templates do processo interno de Spec-Driven Development. O processo não depende de GitHub Spec Kit, extensões ou ferramentas adicionais.

## Documentos

- [Constituição do projeto](constitution.md): princípios obrigatórios e decisões técnicas revisáveis.
- [Template de especificação](templates/spec-template.md).
- [Template de plano](templates/plan-template.md).
- [Template de tarefas](templates/tasks-template.md).
- [Template de validação](templates/validation-template.md).
- [Fluxo de desenvolvimento](../docs/development-workflow.md): fases, aprovações e fechamento.

## Uso

Para uma funcionalidade nova, siga Specify → Plan → Tasks → Implement → Validate → Close. Cada fase tem um artefato correspondente e depende de aprovação explícita antes do avanço. Bugs podem usar documentação proporcional ao risco, preservando critérios de aceitação e validação.

As especificações retrospectivas T-01 a T-04 não fazem parte desta implantação documental. Quando forem preparadas na fase própria, devem declarar que reconstroem o estado atual com base em evidências e não são especificações originais.

Estados recomendados: `Proposto`, `Aguardando aprovação`, `Aprovado`, `Em execução`, `Validado`, `Concluído` e `Substituído`. O estado deve refletir evidências; a existência de um documento ou teste não significa aprovação ou execução.
