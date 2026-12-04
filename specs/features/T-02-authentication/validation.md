# VALIDATION-T-02 — Autenticação e segurança

## Referências e ambiente

- Spec/Plan/Tasks: [spec.md](spec.md), [plan.md](plan.md), [tasks.md](tasks.md).
- Revisões/commits: implementação inicial `e4460d7`; hardening/cobertura `8511da9`; testes Realtime posteriores em `9b3d26d` e `725e17f`; ADR-002 CORS documental em `dbbf7b4`.
- Sistema operacional: testes de integração usam Java/Maven/Testcontainers; sistema operacional em que foram executados não comprovado. README atual prescreve PowerShell para validações frontend.
- Java/Maven/Node/npm/Docker e versões observadas: backend Java 21/Spring Boot 4.1.2; PostgreSQL 17 em Testcontainers; Angular 22/Vitest no estado atual. Versões instaladas na execução histórica não comprovadas.
- Diretórios de execução: Maven em `backend/`; Angular em `frontend/`.
- Limitações ambientais: nenhum log de CI, relatório Surefire/Vitest ou saída de comandos foi identificado como evidência histórica na investigação. Testes não foram executados nesta tarefa, conforme instrução.

## Critérios de aceitação e evidências

| ID | Critério | Evidência/arquivo/log | Execução histórica comprovada | Observações |
|---|---|---|---|---|
| AC-01 | Dado admin e credenciais válidas, ao fazer login, então receber access token e cookie refresh. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`. | Não comprovado | O teste cobre o fluxo integrado; sua execução histórica não foi comprovada. |
| AC-02 | Dado refresh ativo, ao renovar, então receber um refresh diferente; reuso do anterior deve ser recusado. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`. | Não comprovado | O fluxo contém asserção de rotação/replay; execução histórica não comprovada. |
| AC-03 | Dado POST refresh/logout sem CSRF, então rejeitar com 403. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`. | Não comprovado | Há evidência de teste para logout sem CSRF; a auditoria não encontrou asserção explícita equivalente para refresh. Nenhum resultado de execução está disponível. |
| AC-04 | Dado Origin não permitido em POST de auth, então rejeitar com 403; Origin correto permite o fluxo. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`. | Não comprovado | O teste contém cenários de origem; execução histórica não comprovada. |
| AC-05 | Dado endpoint privado sem JWT, então retornar 401; com token inválido/expirado, rejeitar. | `AuthFlowIntegrationTest` e `rejectsExpiredBadSignatureMalformedAndInvalidClaimJwt`. | Não comprovado | Testes existem; não há relatório de execução histórica. |
| AC-06 | Dado access token expirado, ao receber 401 no Angular, então tentar refresh e repetir a chamada uma vez; erro 403 não inicia refresh. | `auth.interceptor.spec.ts`. | Não comprovado | Specs existem; execução histórica não comprovada. |
| AC-07 | Dado recarregamento sem access token em memória, o guard tenta refresh e navega ao login se falhar. | `auth.guard.spec.ts`. | Não comprovado | Specs existem; execução histórica não comprovada. |
| AC-08 | Dado duas renovações concorrentes do mesmo refresh token, exatamente uma deve ser aceita. | `AuthFlowIntegrationTest.acceptsOnlyOneOfTwoConcurrentRefreshRequests`. | Não comprovado | Teste de concorrência PostgreSQL existe; execução histórica não comprovada. |
| AC-09 | Dado o banco de autenticação, ao aplicar as migrations incrementais, então as tabelas de autenticação devem ser criadas. | `AuthMigrationIntegrationTest.appliesIncrementalMigrationsAndCreatesAuthTables`; migration V2. | Não comprovado | Critério adicional; Testcontainers pode desabilitar este teste sem Docker. |
| AC-10 | Dado email desconhecido ou usuário desabilitado, ao tentar autenticar, então não deve ser emitida sessão. | `AuthServiceTest`. | Não comprovado | Critério adicional; testes unitários existem, sem resultado histórico. |
| AC-11 | Dado JWT malformado, com assinatura/issuer inválido ou claims obrigatórias inválidas, então o token deve ser rejeitado. | `AuthFlowIntegrationTest.rejectsExpiredBadSignatureMalformedAndInvalidClaimJwt`. | Não comprovado | Critério adicional; não há asserção individual identificada para cada formato de claim inválida nem evidência de execução. |
| AC-12 | Dado refresh expirado ou revogado, então ele deve ser recusado e somente o hash do token deve ser persistido. | Testes de refresh em `AuthFlowIntegrationTest`. | Não comprovado | Critério adicional; os artefatos cobrem hash/estado, mas não há resultado histórico de execução. |
| AC-13 | Dado bootstrap repetido do administrador, então não deve duplicar usuário nem substituir senha existente. | `AuthFlowIntegrationTest.adminBootstrapIsIdempotentAndDoesNotReplaceExistingPassword`. | Não comprovado | Critério adicional; teste existe, sem resultado histórico. |
| AC-14 | Dado cookie refresh emitido, então seus atributos devem corresponder à política configurada. | `AuthControllerCookieTest.refreshCookieIsHttpOnlySecureAndStrictSameSite` e asserção integrada do default. | Não comprovado | Critério adicional; teste unitário força Secure=true e o teste integrado verifica o default. Execução não comprovada. |
| AC-15 | Dado um usuário autenticado, ao consultar `/me` e fazer logout, então o backend deve retornar a identidade atual e revogar o refresh token utilizado. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`. | Não comprovado | Critério adicional preservado do inventário anterior; teste existe, sem resultado histórico de execução. |

## Comandos executados

| Diretório | Comando exato | Resultado/exit code | Testes/contagem | Observações |
|---|---|---|---|---|
| — | Nenhum teste/build foi executado nesta documentação. | Não executado | Não aplicável | Restrição explícita do prompt T-02. |
| backend | `mvn test` / `mvn clean verify` | Sem evidência histórica de execução. | Contagem histórica não comprovada. | README documenta comandos de validação, mas instrução não comprova execução. |
| frontend | `npm.cmd test -- --watch=false` | Sem evidência histórica de execução. | Contagem histórica não comprovada. | Specs existentes não demonstram resultado. |

## Testes e builds

- **Implementação inicial (`e4460d7`):** um teste integrado `logsInRefreshesRotatesAndLogsOut`, dois testes unitários em `AuthServiceTest` e um teste de migration. Arquivos presentes; resultado de execução não registrado.
- **Hardening (`8511da9`):** cinco cenários integrados adicionais sobre JWT, refresh/hash, concorrência, bootstrap idempotente e usuário disabled; um teste unitário de cookie; sete testes Angular (dois guard, três interceptor, dois serviço). Resultado histórico de execução não comprovado.
- **Evolução de voz posterior:** três cenários em `AuthFlowIntegrationTest` sobre sessão Realtime, rate limit e propriedade de conversa foram acrescentados por commits de voz posteriores (`9b3d26d`, `725e17f`); não fazem parte da cobertura T-02 original.
- Testcontainers: `AuthFlowIntegrationTest` e `AuthMigrationIntegrationTest` declaram `@Testcontainers(disabledWithoutDocker = true)` com PostgreSQL 17. A existência da anotação não comprova que os testes rodaram, nem se foram desabilitados.
- Testes manuais: nenhum registro encontrado para login, reload, cookies em navegador ou produção.
- Builds: nenhum resultado Maven/Angular histórico identificado. Nenhum build executado nesta tarefa.

## Cobertura e lacunas

- CSRF: integração cobre logout sem token CSRF retornando 403; não foi localizada asserção equivalente de refresh sem CSRF.
- Origin: integração cobre origem não permitida; não foi localizada asserção para header Origin ausente nem teste de preflight CORS.
- Cookie: flags são testadas em unitário/integrado; comportamento cross-site real em browser não é coberto.
- JWT: o código posterior verifica UUID de subject, coleção de roles e perfil email/nome; o teste chamado “invalid claim” usa perfil ausente, sem evidência de testes independentes para cada formato inválido.
- Autorização: cobertura inclui endpoint privado sem token e chamadas de voz posteriores; não há matriz de roles por endpoint, coerente com regra atual que exige autenticação sem restringir por role.
- Refresh: testes cobrem token expirado/revogado/replay/hash e corrida no commit posterior; não foi identificado fluxo de revogação de todas as sessões ou política de família de tokens.
- Angular: guard, interceptor e serviço têm testes; não foi encontrado teste dedicado ao componente/formulário de login ou teste de browser completo.
- Operação: não foi comprovado Secure cookie em deploy HTTPS, origem real, preservação/rotação de segredo ou recuperação após perda do banco.
- Execução: commit e arquivo de teste demonstram código existente, não teste executado. Nenhum resultado histórico pode ser classificado como aprovado.

## Revisão de segurança

- Autorização e isolamento: endpoints exceto allowlist exigem JWT. Roles viram authorities, mas as regras atuais não exigem uma role específica. Subject autenticado é a fonte de identidade para `/me`; o isolamento por usuário em conversas pertence a etapas posteriores.
- Validação e dados sensíveis: senha BCrypt; refresh raw em cookie HttpOnly e hash em banco; chave HMAC fora do código; acesso JWT somente em memória no frontend.
- Logs/segredos: `.env` não foi lido; nenhum segredo real foi incluído. `LoginRequest.toString()` mascara password.
- Integrações e falhas: falha de refresh limpa estado Angular; falha de logout também limpa estado local, sem garantia de que cookie/token servidor tenha sido revogado se a chamada não chegou.
- Limites observados: access JWT stateless permanece válido até expirar mesmo depois do logout; Secure cookie depende de configuração; `SameSite=Strict` limita cross-site; não foi identificado rate limit de login, MFA, password reset ou rotação de chaves.

## Git e diff

- `git status --short` antes da edição: 21 arquivos rastreados já modificados entre frontend e prompts SDD/T-04; prompt T-02 estava não rastreado. Nenhum documento T-02 em `specs/features` existia.
- `git status --short` após a edição: as alterações anteriores permanecem; o prompt T-02 continua não rastreado; foi criada somente `specs/features/T-02-authentication/` nesta tarefa.
- `git diff --stat`: mostrou 21 arquivos rastreados preexistentes (1.923 inserções e 1.923 remoções); não inclui os documentos novos não rastreados e os números não são atribuídos a esta tarefa.
- `git -c core.whitespace=cr-at-eol diff --check`: executado; exit code 0, sem saída.
- Os quatro arquivos novos foram verificados separadamente quanto a whitespace final; nenhum problema encontrado.
- Alterações preexistentes preservadas: sim; nenhum código, migration, configuração ou documento fora do diretório T-02 foi alterado.

## Riscos e pendências

- Falhas não resolvidas: não é possível confirmar resultado histórico de qualquer teste/build.
- Validações pendentes: logs contemporâneos, CI ou registros de execução, navegador real e implantação HTTPS.
- Limitações remanescentes: reconstrução documental baseada no histórico e estado atual; não recupera spec/plano/aprovação que não estejam versionados.

## Conclusão e aprovação

- Estado: Parcial
- Conclusão sustentada pelas evidências: implementação inicial e evolução de hardening são identificáveis nos commits e no código; execução dos testes não comprovada.
- Aprovado por: Não comprovado.
- Data: Não comprovada.
- Próxima fase autorizada: Nenhuma. T-03 não é iniciada por esta tarefa.
