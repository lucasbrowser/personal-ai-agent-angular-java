# SPEC-T-02 — Autenticação e segurança

## Identificação e status

- ID: T-02
- Status: Concluído como reconstrução documental; não representa aprovação histórica.
- Tipo: reconstrução retrospectiva
- Responsável: Não inferido além dos metadados Git disponíveis.
- Data e revisão: reconstrução baseada nos commits `e4460d7` e `8511da9` e no estado atual; sem atribuir data à especificação original.
- Proveniência das informações: reconstrução retrospectiva baseada em commits, código, testes, migrations e documentação do repositório.

> Estes artefatos não são a especificação original da T-02. O histórico identifica `e4460d7` como implementação inicial de login JWT e rotação de refresh token e `8511da9` como hardening/expansão de cobertura. Não foi localizado spec, plano ou lista original de tarefas T-02.

## Contexto e problema

Após a fundação, a aplicação precisava de autenticação para o acesso privado à API e de uma forma de recuperar a sessão do browser sem guardar o access token em armazenamento persistente. A implementação inicial foi adicionada em `e4460d7`. O commit `8511da9` posteriormente ampliou a validação de claims JWT e a cobertura de testes.

O escopo reconstruído é autenticação de administrador inicial, JWT bearer, refresh token rotativo em cookie HttpOnly, CSRF/origin para as operações baseadas no cookie e proteção das rotas Angular. Não há cadastro público.

Evidências principais: [`AuthController.java`](../../../backend/src/main/java/com/jarvis/ai/auth/controller/AuthController.java), [`AuthService.java`](../../../backend/src/main/java/com/jarvis/ai/auth/service/AuthService.java), [`SecurityConfig.java`](../../../backend/src/main/java/com/jarvis/ai/shared/config/SecurityConfig.java), [`AuthService` Angular](../../../frontend/src/app/auth/auth.service.ts), e commits `e4460d7`/`8511da9`.

## Objetivos

- Autenticar o administrador inicial e proteger endpoints da API com JWT.
- Emitir access token de curta duração e renovar a sessão por refresh token rotativo.
- Guardar o refresh token em cookie protegido e persistir apenas seu hash no banco.
- Mitigar CSRF nas operações de refresh/logout e validar a origem dos POSTs de autenticação.
- Recuperar a sessão após recarga sem persistir access token em `localStorage` ou `sessionStorage`.

Os objetivos acima descrevem capacidades observadas; não há evidência de um documento original com esta redação.

## Fora de escopo

- Cadastro público, recuperação/alteração de senha, MFA, lista de sessões ou controle de dispositivos.
- Autorização granular baseada em roles além de exigir autenticação nas rotas protegidas.
- Revogação imediata de access JWT já emitido.
- OAuth/OpenID com provedor externo.
- CORS como decisão documental ADR: a configuração foi introduzida na implementação inicial, mas o ADR-002 é posterior.
- Credenciais efêmeras OpenAI, WebRTC e voz. Testes que cobrem esses fluxos foram acrescentados em commits posteriores de voz.

## Usuários e cenários

| Usuário/ator | Cenário | Resultado esperado observado/reconstruído |
|---|---|---|
| Administrador inicial | Inicia a aplicação com configuração de administrador | Se o usuário não existir, criar usuário administrador com senha codificada; falhar startup se configuração obrigatória estiver ausente/inválida. |
| Administrador | Envia email e senha válidos | Receber access JWT e refresh cookie; usuário aparece na resposta. |
| Browser autenticado | Chama rota privada | Enviar access JWT como Bearer; backend valida e cria principal JWT. |
| Browser após recarga/expiração do access token | Renova a sessão | Obter CSRF e enviar refresh cookie; receber access token novo e refresh cookie rotacionado. |
| Browser | Faz logout | Enviar CSRF e cookie; backend revoga refresh token e expira cookie; frontend limpa estado em memória. |
| Cliente não autenticado | Acessa endpoint privado | Receber 401; 403 indica acesso negado ou origem/CSRF inválidos. |

## Estado atual do sistema

- **Implementação inicial comprovada:** `e4460d7` adiciona `AuthController`, `AuthService`, repositórios, modelo/DTOs, `JwtConfig`, `SecurityConfig`, CORS, migration V2, bootstrap de administrador, serviços/guard/interceptor Angular e testes iniciais. O snapshot em `e4460d7` é o primeiro estado funcional identificável.
- **Evolução posterior comprovada:** `8511da9` acrescenta validação de claims obrigatórias no decoder JWT, teste de cookie, cenários de JWT/refresh/concorrência/bootstrap/usuário desabilitado, testes Angular de auth e pequena alteração de injeção no componente de login.
- **Evolução posterior fora de T-02:** commits de voz (`9b3d26d`, `725e17f` e outros) acrescentam testes de autorização da sessão Realtime à classe `AuthFlowIntegrationTest`; esses cenários não são atribuídos à implementação original de autenticação.
- **Estado atual comprovado:** endpoints, cookies, claims, frontend e migration descritos neste documento estão presentes no código atual. O ADR-002 sobre política CORS foi documentado mais tarde em `dbbf7b4`; não é evidência de decisão/documentação original da T-02.
- **Não comprovado:** aprovação formal da spec/plano, execução histórica dos testes/builds e validação em navegador/ambiente de produção.

## Requisitos funcionais

| ID | Requisito/capacidade | Proveniência | Prioridade |
|---|---|---|---|
| FR-01 | Autenticar usuário habilitado por email/senha e retornar erro genérico para credenciais inválidas; não oferecer cadastro público. | Implementação inicial comprovada em `e4460d7`; redação original do requisito não encontrada. | Alta |
| FR-02 | Criar um administrador inicial a partir de configuração externa se ainda não existir. | Implementação inicial comprovada em `e4460d7`; comportamento idempotente testado em `8511da9`. | Alta |
| FR-03 | Emitir access JWT com issuer, subject do usuário, perfil/roles e validade; autenticar rotas privadas por Bearer. | Emissão e validação de issuer/tempo/assinatura na implementação inicial; validação de subject UUID, roles e perfil é evolução de `8511da9`. | Alta |
| FR-04 | Emitir refresh token aleatório, persistir seu hash, expirando/revogado de forma consultável e rotacioná-lo em cada refresh válido. | Implementação inicial comprovada em `e4460d7`; hash, replay e concorrência cobertos em testes posteriores `8511da9`. | Alta |
| FR-05 | Revogar refresh token correspondente no logout e limpar o cookie. | Implementação inicial comprovada em `e4460d7`; teste do fluxo integrado existe desde esse commit. | Alta |
| FR-06 | Disponibilizar token CSRF e exigir proteção CSRF em POSTs de refresh/logout; exigir Origin permitido nos POSTs da área de autenticação. | Implementação inicial comprovada em `e4460d7`; testes do fluxo em `AuthFlowIntegrationTest`. | Alta |
| FR-07 | Permitir health e endpoints de auth necessários sem JWT e exigir autenticação nos demais endpoints. | Implementação inicial comprovada em `e4460d7`. | Alta |
| FR-08 | Manter access token em memória, usar refresh cookie com credenciais, restaurar sessão no guard e renovar uma chamada que recebeu 401. | Implementação inicial comprovada em `e4460d7`; testes unitários Angular adicionados em `8511da9`. | Alta |
| FR-09 | Rejeitar JWT sem subject UUID, roles válidas e email/nome não vazios. | Evolução posterior comprovada em `8511da9`; não atribuir à primeira implementação. | Alta |

## Requisitos não funcionais

| ID | Requisito verificável | Proveniência | Método de validação |
|---|---|---|---|
| NFR-01 | Assinar/validar access token com HS256 e chave de pelo menos 32 bytes configurada fora do código. | Implementação inicial comprovada em `e4460d7`. | Inspecionar `JwtConfig`, `SecurityConfig` e propriedades; teste de assinatura/validação. |
| NFR-02 | Access JWT tem validade de 900 segundos; refresh token tem validade de 604800 segundos. | Valores de emissão/cookie no código inicial `e4460d7`. | Inspecionar `AuthService` e `AuthController`; teste de expiração. |
| NFR-03 | Codificar senhas com BCrypt strength 12. | Implementação inicial comprovada em `e4460d7`. | Inspecionar `SecurityConfig` e fluxo de bootstrap/login. |
| NFR-04 | Refresh raw é gerado com 48 bytes aleatórios, codificado Base64 URL-safe sem padding, e somente seu SHA-256 hexadecimal é armazenado. | Implementação inicial comprovada; persistência do hash testada em evolução `8511da9`. | Inspecionar serviço/repositório e consultar banco de teste. |
| NFR-05 | Cookie refresh é HttpOnly, SameSite Strict, path `/api/v1/auth`, max-age de sete dias; Secure depende de configuração e default é false. | Implementação inicial comprovada em `e4460d7`; testes posteriores cobrem Secure true e default false. | Teste de cookie e inspeção da configuração. |
| NFR-06 | CSRF cookie fica acessível ao browser para o header double-submit; access token não é persistido em armazenamento web persistente. | Implementação inicial comprovada no repositório Spring e Angular. | Inspecionar configuração Angular/Spring e testes de serviço. |

## Segurança e privacidade

- Identidade, autenticação e autorização: subject JWT é UUID do usuário. Converter usa claim `roles` para authorities `ROLE_`; a regra atual exige autenticação, sem regras por role nas rotas.
- Isolamento e propriedade dos dados: T-02 estabelece identidade/principal. Isolamento de conversas e memórias foi implementado nas etapas de domínio posteriores e não deve ser atribuído à T-02.
- Dados sensíveis, retenção e logs: senha é codificada com BCrypt; refresh token é armazenado como SHA-256; `LoginRequest.toString()` mascara senha. Access JWT fica em memória no frontend; refresh é HttpOnly. Nenhum segredo real é documentado aqui.
- Entradas e integrações externas: variáveis `JARVIS_JWT_SECRET`, `JARVIS_ADMIN_EMAIL`, `JARVIS_ADMIN_PASSWORD`, `JARVIS_FRONTEND_ORIGIN` e `JARVIS_SECURE_COOKIE`; `.env` não foi lido. Não há provedor de identidade externo.
- Ameaças/limites de confiança: Origin/CORS e CSRF são proteções distintas. O CSRF matcher cobre POST refresh/logout; Origin filter verifica POSTs sob `/api/v1/auth/`. JWT é stateless e logout não invalida access JWT já emitido. A aplicação depende de segredo HMAC único, sem rotação multi-chave identificada.

## Contratos e integrações

- `GET /api/v1/auth/csrf`: retorna token CSRF e publica cookie `XSRF-TOKEN`.
- `POST /api/v1/auth/login`: recebe email/senha; retorna access token e usuário; define cookie refresh.
- `POST /api/v1/auth/refresh`: usa cookie refresh + CSRF; retorna access token e rotaciona cookie.
- `POST /api/v1/auth/logout`: usa cookie refresh + CSRF; revoga o token e expira cookie.
- `GET /api/v1/auth/me`: retorna usuário atual autenticado.
- CORS: origem exata configurada; `GET`, `POST`, `OPTIONS`; headers `Content-Type`, `Authorization`, `X-XSRF-TOKEN`; credenciais permitidas em `/api/**`. Esta configuração foi incluída em `e4460d7`; ADR-002 é documentação posterior.
- Persistência: PostgreSQL/Flyway V2; sem Redis ou sessão HTTP de servidor.

## Critérios de aceitação

| ID | Dado / quando / então | Evidência verificável |
|---|---|---|
| AC-01 | Dado admin e credenciais válidas, ao fazer login, então receber access token e cookie refresh. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`; resultado histórico não comprovado. |
| AC-02 | Dado refresh ativo, ao renovar, então receber um refresh diferente; reuso do anterior deve ser recusado. | Mesmo teste de fluxo; replay 401. Execução histórica não comprovada. |
| AC-03 | Dado POST refresh/logout sem CSRF, então rejeitar com 403. | Fluxo integrado prova logout sem CSRF; refresh sem CSRF não tem asserção explícita encontrada. |
| AC-04 | Dado Origin não permitido em POST de auth, então rejeitar com 403; Origin correto permite o fluxo. | `AuthFlowIntegrationTest.logsInRefreshesRotatesAndLogsOut`. Execução histórica não comprovada. |
| AC-05 | Dado endpoint privado sem JWT, então retornar 401; com token inválido/expirado, rejeitar. | Fluxo integrado e `rejectsExpiredBadSignatureMalformedAndInvalidClaimJwt` (posterior). Execução histórica não comprovada. |
| AC-06 | Dado access token expirado, ao receber 401 no Angular, então tentar refresh e repetir a chamada uma vez; erro 403 não inicia refresh. | `auth.interceptor.spec.ts`; execução histórica não comprovada. |
| AC-07 | Dado recarregamento sem access token em memória, o guard tenta refresh e navega ao login se falhar. | `auth.guard.spec.ts`; execução histórica não comprovada. |
| AC-08 | Dado duas renovações concorrentes do mesmo refresh token, exatamente uma deve ser aceita. | `AuthFlowIntegrationTest.acceptsOnlyOneOfTwoConcurrentRefreshRequests` (posterior); execução histórica não comprovada. |

## Cenários de teste

- Unitários: credencial desconhecida/usuário desabilitado; cookie; serviço, interceptor e guard Angular.
- Integração: login/me/refresh/logout, CSRF, Origin, migration V2, JWT inválido, hash/revogação e concorrência de refresh.
- Interface/fluxo manual: tela de login, recarga da Home e logout; sem registro de validação manual.
- Segurança/concorrência/falhas: JWT expirado/assinatura/issuer/claims, replay refresh, corrida de refresh, usuário desabilitado, 401/403 e origem não permitida.

## Dependências e restrições

- Dependências confirmadas: Spring Security OAuth2 Resource Server/JWT, Spring JDBC, PostgreSQL, Flyway, BCrypt, Angular HttpClient/RxJS e cookie/CSRF do navegador.
- Restrições técnicas/operacionais: stateless JWT; API requer segredo de pelo menos 32 bytes e configuração admin; `JARVIS_SECURE_COOKIE` deve ser habilitado sob HTTPS. Não há cadastro público.
- Compatibilidade de dados: migration V2 acrescenta `jarvis.users` e `jarvis.refresh_tokens` sobre V1. V2 não foi alterada por commits posteriores identificados.

## Hipóteses e questões em aberto

| Item | Tipo (hipótese/pergunta) | Como confirmar | Estado |
|---|---|---|---|
| Testes de `e4460d7`/`8511da9` foram executados antes dos commits? | Pergunta | CI/logs contemporâneos ou relatório de execução. | Não comprovado no histórico consultado. |
| Foram exigidas regras de autorização por role? | Pergunta | Spec original ou decisões da tarefa. | Não comprovado; implementação só exige autenticação. |
| Havia requisito original de login single-admin e rotação? | Pergunta | Spec original fora dos artefatos encontrados. | O título do commit `e4460d7` e código comprovam capacidades, não a redação original do requisito. |
| Havia testes manuais em navegador/produção? | Pergunta | Evidência de validação externa. | Não comprovado. |
| A política de CORS foi decidida na T-02? | Pergunta | Registro contemporâneo da decisão. | Código CORS foi adicionado em `e4460d7`; ADR-002 que registra política atual é posterior (`dbbf7b4`). |

## Aprovação

- Escopo aprovado por: Não comprovado nos artefatos disponíveis.
- Data: Não comprovada.
- Decisões/condições: reconstrução histórica; diferenciar implementação inicial, hardening posterior e funcionalidades de voz.
- A próxima fase autorizada é somente: Não aplicável; esta documentação não autoriza implementar ou iniciar T-03.
