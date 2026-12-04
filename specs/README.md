# Spec-Driven Development do Jarvis

Este diretório contém a constituição e os templates do processo interno de Spec-Driven Development. O processo não depende de GitHub Spec Kit, extensões ou ferramentas adicionais.

## Documentos

- [Constituição do projeto](constitution.md): princípios obrigatórios e decisões técnicas revisáveis.
- [Template de especificação](templates/spec-template.md).
- [Template de plano](templates/plan-template.md).
- [Template de tarefas](templates/tasks-template.md).
- [Template de validação](templates/validation-template.md).
- [Fluxo de desenvolvimento](../docs/development-workflow.md): fases, aprovações e fechamento.

## Funcionalidades documentadas

Os documentos T-01 a T-04 são reconstruções retrospectivas: registram o escopo inicial e as evoluções posteriores que podem ser sustentadas pelas evidências disponíveis. Não substituem especificações originais nem comprovam aprovação histórica.

| ID e nome | Relação e evolução | Status documental | Implementação observada | Validação da implementação | Documentos |
|---|---|---|---|---|---|
| T-01 — Fundação | Base do repositório, backend, health, PostgreSQL/Flyway e scaffold Angular. | Reconstrução retrospectiva concluída. | Artefatos identificados no snapshot `d45e680`; funcionalidades posteriores não pertencem ao escopo inicial. | Execução histórica de testes/builds não comprovada. | [Spec](features/T-01-foundation/spec.md) · [Plan](features/T-01-foundation/plan.md) · [Tasks](features/T-01-foundation/tasks.md) · [Validation](features/T-01-foundation/validation.md) |
| T-02 — Autenticação e segurança | Depende da fundação T-01; distingue autenticação inicial do hardening posterior. | Reconstrução retrospectiva concluída. | Implementação rastreável em `e4460d7`, com hardening posterior em `8511da9`. | Testes estão documentados; execução histórica não comprovada. | [Spec](features/T-02-authentication/spec.md) · [Plan](features/T-02-authentication/plan.md) · [Tasks](features/T-02-authentication/tasks.md) · [Validation](features/T-02-authentication/validation.md) |
| T-03 — Voz Realtime | Usa autenticação T-02; registra integração inicial e separa contexto, persistência e retomada como evoluções posteriores. | Reconstrução retrospectiva concluída. | Integração inicial rastreável em `9b3d26d`; evoluções posteriores descritas nos artefatos T-03/T-04. | Execução histórica e teste real browser/OpenAI não comprovados. | [Spec](features/T-03-realtime-voice/spec.md) · [Plan](features/T-03-realtime-voice/plan.md) · [Tasks](features/T-03-realtime-voice/tasks.md) · [Validation](features/T-03-realtime-voice/validation.md) |
| T-04 — Conversas e memória | Depende de identidade/autorização T-02 e amplia a integração de voz T-03 com persistência, contexto, histórico e retomada. | Reconstrução retrospectiva concluída. | Migrations, APIs e evolução frontend/backend rastreáveis nos commits e código citados nos documentos; extração automática de memórias não está implementada. | Testes existentes não comprovam execução histórica; validação real browser/OpenAI não comprovada. | [Spec](features/T-04-conversation-memory/spec.md) · [Plan](features/T-04-conversation-memory/plan.md) · [Tasks](features/T-04-conversation-memory/tasks.md) · [Validation](features/T-04-conversation-memory/validation.md) |

**Como interpretar os status:** “reconstrução retrospectiva concluída” descreve os documentos, não o aceite histórico da funcionalidade. “Implementação observada” indica evidência em código/snapshot/commits. Os relatórios de validação não encontraram comprovantes de execução histórica das suítes; testes listados são evidência de cobertura existente, não de aprovação. Consulte os ADRs [ADR-001](../docs/decisions/ADR-001-modular-monolith.md) e [ADR-002](../docs/decisions/ADR-002-cors-policy.md) para decisões relacionadas à arquitetura e CORS.

Recomendação futura, sem implementação ou aprovação implícita: avaliar um ADR específico para a fronteira de confiança entre o browser e OpenAI Realtime se essa arquitetura for revisada.

## Uso

Para uma funcionalidade nova, siga Specify → Plan → Tasks → Implement → Validate → Close. Cada fase tem um artefato correspondente e depende de aprovação explícita antes do avanço. Bugs podem usar documentação proporcional ao risco, preservando critérios de aceitação e validação.

As reconstruções retrospectivas T-01 a T-04 estão listadas acima. Novas reconstruções devem identificar a proveniência, citar evidências e não se apresentar como especificações originais.

Estados recomendados: `Proposto`, `Aguardando aprovação`, `Aprovado`, `Em execução`, `Validado`, `Concluído` e `Substituído`. O estado deve refletir evidências; a existência de um documento ou teste não significa aprovação ou execução.
