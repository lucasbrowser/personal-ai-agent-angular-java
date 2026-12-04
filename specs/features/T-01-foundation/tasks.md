# TASKS-T-01 — Fundação do Jarvis

## Referências e estado geral

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- Status: Reconstruído retrospectivamente a partir do escopo e dos artefatos do commit `d45e680`.
- Aprovação para implementação: Não comprovada nos registros disponíveis. Este documento não autoriza implementação.

## Tarefas

| ID | Descrição e resultado | Dependências | Arquivos/módulos | Critério verificável | Testes exigidos | Estado | Evidências |
|---|---|---|---|---|---|---|---|
| T-01.1 | Estruturar o workspace inicial e registrar instruções de execução. | — | README, backend, frontend, infrastructure, scripts | Bootstrap e comandos documentados no README do snapshot. | Inspeção documental; execução dos comandos não comprovada. | Concluída no snapshot (artefatos presentes); execução não comprovada | Commit `d45e680`; seção “Escopo da T-01” do README incluída nesse commit. |
| T-01.2 | Criar aplicação backend Spring Boot com Java 21 e dependências Maven iniciais. | T-01.1 | `backend/pom.xml`, `JarvisApplication.java` | POM declara Java 21 e Boot 4.1.2; classe principal inicializa aplicação. | Build Maven; execução histórica não comprovada. | Concluída no snapshot; build não comprovado | POM e classe principal adicionados em `d45e680`. |
| T-01.3 | Implementar endpoint básico de saúde. | T-01.2 | `shared/health/HealthController.java` | `GET /api/v1/health` retorna app, `UP` e timestamp. | `HealthControllerTest`; execução histórica não comprovada. | Concluída no snapshot; execução não comprovada | Controller, rota e resposta documentados no README e código do bootstrap. |
| T-01.4 | Configurar PostgreSQL local pelo Docker Compose. | T-01.1 | `infrastructure/docker-compose.yml` | PostgreSQL 17, porta 5432, volume nomeado e healthcheck configurados. | Subir Compose/validar health; execução histórica não comprovada. | Concluída no snapshot; execução não comprovada | Compose adicionado em `d45e680`. |
| T-01.5 | Adicionar migration inicial Flyway para o schema base. | T-01.2, T-01.4 | `application.yml`, `V1__create_initial_schema.sql` | Flyway habilitado no classpath e V1 cria schema `jarvis`. | Inicialização contra PostgreSQL; execução histórica não comprovada. | Concluída no snapshot; aplicação da migration não comprovada | Configuração e migration adicionadas em `d45e680`. |
| T-01.6 | Adicionar teste unitário inicial do backend. | T-01.3 | `HealthControllerTest.java` | Teste verifica nome, estado e timestamp do health controller. | `mvn test`; execução histórica não comprovada. | Concluída quanto ao artefato de teste; resultado não comprovado | Teste existe no commit de bootstrap e o README histórico inclui teste unitário no escopo. |
| T-01.7 | Disponibilizar script de geração do frontend Angular e scaffold inicial. | T-01.1 | `scripts/init-frontend.ps1`, `frontend/` | Script invoca `ng new` com routing, SCSS, standalone e strict; scaffold consta no commit. | Gerar e iniciar frontend; execução histórica não comprovada. | Concluída no snapshot; execução do script/build não comprovada | Script e arquivos Angular estão em `d45e680`; README histórico descreve o fluxo. |

> “Concluída no snapshot” significa que o deliverable está identificável no commit de bootstrap e é coerente com o escopo registrado naquele README. Não significa que a aplicação, migration, Compose ou teste foram executados com sucesso.

## Ordem e observações

1. T-01.1 estabelece o workspace.
2. T-01.2 habilita T-01.3 e T-01.5.
3. T-01.4 fornece o banco para inicialização com Flyway.
4. T-01.6 depende do health controller.
5. T-01.7 é um fluxo separado, dependente de Node/npm e Angular CLI.

O snapshot não comprova aprovações, paralelismo ou sequência real de execução. Autenticação, voz, conversas, histórico e memória aparecem explicitamente como etapas futuras no README de `d45e680` e não são tarefas T-01 nesta reconstrução.

## Aprovação

- Tarefas aprovadas por: Não comprovado.
- Data: Não comprovada.
- Escopo autorizado: Nenhuma autorização de execução é inferida retrospectivamente.
- Restrições: Preservar a distinção entre artefato presente e validação executada; não atribuir recursos posteriores à T-01.
