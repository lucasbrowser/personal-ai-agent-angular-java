# VALIDATION-T-01 — Fundação do Jarvis

## Referências e ambiente

- Spec/Plan/Tasks: [spec.md](spec.md), [plan.md](plan.md), [tasks.md](tasks.md).
- Revisão/commit avaliado: `d45e680` (`chore: bootstrap Jarvis personal AI agent workspace`); comparação de contexto com o estado atual. Não foi executada validação da aplicação nesta tarefa documental.
- Sistema operacional: README do bootstrap instrui uso de PowerShell; sistema operacional usado historicamente não comprovado.
- Java/Maven/Node/npm/Docker e versões observadas: README de `d45e680` declara JDK 21, Maven 3.9+, Node compatível com Angular 22, npm e Docker Desktop/Compose. POM fixa Java 21 e Spring Boot 4.1.2; Compose usa PostgreSQL 17. Versões efetivamente instaladas durante T-01 não comprovadas.
- Diretórios de execução: backend para Maven; raiz para Docker Compose e script PowerShell; frontend para `npm start`, segundo README de `d45e680`.
- Limitações ambientais: não há logs de CI, saídas de console ou relatórios de execução históricos no repositório consultado. Esta atividade não executou testes/builds para produzir evidência histórica.

## Critérios de aceitação e evidências

| ID | Critério | Evidência/arquivo/log | Execução histórica comprovada | Observações |
|---|---|---|---|---|
| AC-01 | Dado o backend configurado, ao iniciar a aplicação, então o endpoint de saúde deve responder com status `UP`. | `HealthController.java` e `HealthControllerTest.java` no snapshot `d45e680`. | Não comprovado | O teste verifica o controller; não há resultado histórico nem registro de chamada HTTP. |
| AC-02 | Dado o serviço PostgreSQL, ao iniciar o Compose, então o container deve passar no healthcheck e armazenar dados no volume nomeado. | `infrastructure/docker-compose.yml` define PostgreSQL 17, `pg_isready` e volume nomeado. | Não comprovado | Configuração está presente; não há saída histórica de `docker compose ps` ou healthcheck. |
| AC-03 | Dado o backend conectado ao banco, ao executar a inicialização com Flyway, então a migration V1 deve criar o schema `jarvis`. | `application.yml` e `V1__create_initial_schema.sql`. | Não comprovado | Migration e configuração estão presentes; não há log de aplicação Flyway nem consulta histórica ao banco. |
| AC-04 | Dado o script PowerShell e uma pasta `frontend` vazia, ao executá-lo, então deve gerar o projeto Angular configurado. | `scripts/init-frontend.ps1` e arquivos Angular do snapshot. | Não comprovado | Os artefatos existem; execução histórica do script não foi registrada. |
| AC-05 | Dado o scaffold Angular, ao executar o teste fornecido, então a aplicação deve criar o componente raiz e renderizar o título scaffold. | `frontend/src/app/app.spec.ts` do snapshot. | Não comprovado | Testes existem; não há relatório de execução histórica. |
| AC-06 | Dado o backend iniciado, ao consultar `GET /api/v1/health` por HTTP, então a rota deve responder conforme documentado. | Rota no `HealthController` e README do snapshot `d45e680`. | Não comprovado | Critério suplementar; não há log de execução HTTP. |
| AC-07 | Dado o Actuator configurado, ao consultar o endpoint de health, então ele deve expor o estado de saúde. | Configuração `application.yml` e README do snapshot. | Não comprovado | Critério suplementar; configuração existe, mas consulta histórica não comprovada. |
| AC-08 | Dado o frontend scaffold gerado, ao iniciá-lo localmente, então a aplicação Angular deve ficar disponível para o desenvolvedor. | Script e instruções do README do snapshot. | Não comprovado | Critério suplementar; não há saída histórica de `npm start` nem validação manual. |

## Comandos executados

| Diretório | Comando exato | Resultado/exit code | Testes/contagem | Observações |
|---|---|---|---|---|
| backend | `mvn clean verify` | Não comprovado historicamente | Não comprovado | Instruído pelo README do bootstrap; nenhum resultado versionado. Não executado nesta reconstrução. |
| backend | `mvn spring-boot:run` | Não comprovado historicamente | Não aplicável | Instruído pelo README do bootstrap; nenhum resultado versionado. Não executado nesta reconstrução. |
| raiz | `docker compose --env-file .env -f infrastructure/docker-compose.yml up -d` | Não comprovado historicamente | Não aplicável | Instruído pelo README do bootstrap; nenhum resultado versionado. Não executado nesta reconstrução. |
| frontend | `npm start` | Não comprovado historicamente | Não aplicável | Instruído pelo README do bootstrap; nenhum resultado versionado. Não executado nesta reconstrução. |

Não houve comandos de teste/build de aplicação executados nesta tarefa documental. Os comandos acima são registrados como instruções do README histórico, não como execuções.

## Testes e builds

- Backend unitário/integração: o snapshot T-01 contém `HealthControllerTest`, um teste unitário de controller. Não foi identificada integração de banco atribuível à T-01. Execução histórica não comprovada.
- Testcontainers/Docker e testes ignorados: não havia teste Testcontainers no snapshot `d45e680`; Compose define PostgreSQL local. Nenhum resultado de Docker foi registrado.
- Frontend: `app.spec.ts` contém dois testes scaffold de criação do app e renderização do título. Execução histórica não comprovada.
- Build backend/frontend: README histórico instrui `mvn clean verify`; frontend usa build do Angular CLI e script `npm start`, mas não há saída de build ou de teste.
- Testes manuais: URLs health aparecem no README; não há checklist ou registro de execução manual.

## Revisão de segurança

- Autorização e isolamento: autenticação não era parte da T-01 conforme o README de bootstrap; não atribuir controles implementados posteriormente.
- Validação e dados sensíveis: configurações de datasource usam variáveis de ambiente com defaults de desenvolvimento no snapshot. Não foi comprovada configuração segura de produção.
- Logs/segredos: nenhum arquivo `.env` foi consultado; nenhuma credencial é reproduzida neste documento.
- Integrações e falhas: PostgreSQL é a dependência operacional; OpenAI/Realtime não pertence ao snapshot inicial.

## Git e diff

- `git status --short` antes da edição: alterações preexistentes em configurações/componentes/testes do frontend e prompts SDD/T-04; o próprio prompt SDD-02.1 estava não rastreado. A pasta `specs/features/` não existia.
- `git status --short` após a edição: as entradas preexistentes continuam presentes e foi adicionada `specs/features/T-01-foundation/` com os quatro documentos desta tarefa.
- `git diff --stat`: mostrou 20 arquivos rastreados preexistentes modificados (1.682 inserções e 1.682 remoções); esses números não incluem os quatro arquivos novos não rastreados e não são atribuídos a esta tarefa.
- `git -c core.whitespace=cr-at-eol diff --check`: executado após as alterações; exit code 0, sem saída.
- Os arquivos novos não entram no `git diff --check` enquanto não rastreados; os quatro foram verificados separadamente quanto a whitespace final e não têm ocorrências.
- Alterações preexistentes preservadas: sim; nenhuma alteração em código ou arquivos preexistentes foi feita nesta etapa.

## Riscos e pendências

- Falhas não resolvidas: nenhum resultado histórico está disponível para declarar falha ou sucesso de testes/build.
- Validações pendentes: confirmação contemporânea dos comandos Maven, Angular, Docker Compose, Flyway e endpoints health.
- Limitações remanescentes: os documentos são uma reconstrução posterior baseada no commit de bootstrap; não recuperam conversas, aprovações ou logs fora do repositório.

## Conclusão e aprovação

- Estado: Parcial
- Conclusão sustentada pelas evidências acima: os artefatos-base e o escopo T-01 estão identificados no commit `d45e680`; execução histórica dos critérios não está comprovada.
- Aprovado por: Não comprovado.
- Data: Não comprovada.
- Próxima fase autorizada: Nenhuma. Esta documentação não inicia T-02, T-03 ou T-04.
