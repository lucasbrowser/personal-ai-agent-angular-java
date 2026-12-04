# PLAN-T-02 — Autenticação e segurança

## Referência e status

- Especificação relacionada: [spec.md](spec.md)
- Status: Reconstrução retrospectiva; plano original/aprovação não localizados.
- Revisão/data: commits `e4460d7`, `8511da9` e código atual; sem inferir data original do plano.

> O conteúdo abaixo descreve a arquitetura implementada, não um plano contemporâneo comprovado.

## Diagnóstico do código existente

- Fluxos e contratos atuais: login em `/api/v1/auth/login`; acesso JWT por Bearer; refresh e logout por cookie + CSRF; guard restaura sessão após reload; interceptor renova chamadas que recebem 401.
- Módulos/arquivos relevantes: [`AuthController`](../../../backend/src/main/java/com/jarvis/ai/auth/controller/AuthController.java), [`AuthService`](../../../backend/src/main/java/com/jarvis/ai/auth/service/AuthService.java), [`UserRepository`](../../../backend/src/main/java/com/jarvis/ai/auth/repository/UserRepository.java), [`RefreshTokenRepository`](../../../backend/src/main/java/com/jarvis/ai/auth/repository/RefreshTokenRepository.java), [`SecurityConfig`](../../../backend/src/main/java/com/jarvis/ai/shared/config/SecurityConfig.java), [`JwtConfig`](../../../backend/src/main/java/com/jarvis/ai/shared/config/JwtConfig.java), [`V2`](../../../backend/src/main/resources/db/migration/V2__create_auth_tables.sql), [`Angular AuthService`](../../../frontend/src/app/auth/auth.service.ts), [`authGuard`](../../../frontend/src/app/auth/auth.guard.ts) e [`authInterceptor`](../../../frontend/src/app/auth/auth.interceptor.ts).
- Padrões preservados: Spring Security stateless resource server, Spring JDBC/SQL explícito, JWT Bearer, refresh token separado em cookie, token CSRF cookie/header, Angular standalone/HttpClient.
- Evidências e lacunas: primeira implementação em `e4460d7`; hardening claim-validator e cobertura em `8511da9`; execução histórica não comprovada. Não há documentação de segurança dedicada: README e overview descrevem o estado atual; ADR-002 trata somente CORS e é posterior.

## Arquitetura proposta (reconstrução do implementado)

- Componentes e responsabilidades:
  - `AuthController`: HTTP para CSRF, login, refresh, logout e `/me`; refresh token só é devolvido em cookie.
  - `AuthService`: normalização/validação de login, emissão JWT, rotação e revogação de refresh, consulta do usuário atual.
  - `UserRepository`/`RefreshTokenRepository`: JDBC para usuários e hashes de refresh token.
  - `AdminUserInitializer`: bootstrap de administrador a partir de env; cria apenas se não existir.
  - `JwtConfig`/`SecurityConfig`: chave HMAC, encoder/decoder, validação, filtro JWT, autorização, CSRF, CORS e Origin.
  - Angular `AuthService`: token em memória, CSRF e chamadas de sessão com credenciais; `authGuard`: restauração; `authInterceptor`: Bearer/renovação; login component: UI.
- Fluxo de login:

```mermaid
sequenceDiagram
    participant B as Browser/Angular
    participant A as AuthController
    participant S as AuthService
    participant DB as PostgreSQL
    B->>A: GET /auth/csrf (withCredentials)
    A-->>B: token CSRF + cookie XSRF-TOKEN
    B->>A: POST /auth/login (Origin + credenciais)
    A->>S: login(email, password)
    S->>DB: localizar usuário e verificar BCrypt
    S->>DB: salvar hash do refresh token
    A-->>B: access JWT + cookie HttpOnly jarvis_refresh
```

- Fluxo de recarga/refresh:

```mermaid
sequenceDiagram
    participant G as Angular guard
    participant AS as AuthService
    participant A as AuthController
    participant S as AuthService backend
    participant DB as PostgreSQL
    G->>AS: token ausente em memória
    AS->>A: GET /auth/csrf (withCredentials)
    A-->>AS: CSRF + XSRF cookie
    AS->>A: POST /auth/refresh (cookie + X-XSRF-TOKEN)
    A->>S: validar/revogar refresh atual e emitir novo par
    S->>DB: localizar hash ativo e atualização condicional de revogação
    S->>DB: persistir hash do refresh novo
    A-->>AS: access JWT + cookie refresh rotacionado
    AS-->>G: sessão restaurada ou false
```

- Fluxo de logout: Angular busca CSRF, envia POST logout com cookie/CSRF; backend revoga o refresh correspondente e expira cookie; Angular limpa token/user locais. Em caso de erro HTTP, Angular também limpa estado local, mas o backend pode não ter recebido a revogação.
- Alternativas consideradas e motivo da escolha: não há registro histórico de alternativas. A implementação separa access JWT curto em memória do refresh cookie persistente; não há evidência de sessão server-side ou provedor externo.

## Componentes e arquivos

| Área/arquivo | Alteração implementada | Justificativa/evidência |
|---|---|---|
| `backend/src/main/java/com/jarvis/ai/auth/controller/AuthController.java` | Rotas csrf/login/refresh/logout/me, cookie refresh e resposta JSON. | Adicionado em `e4460d7`. |
| `backend/src/main/java/com/jarvis/ai/auth/service/AuthService.java` | Autenticação, emissão/validação de sessão, rotação e revogação. | Adicionado em `e4460d7`. |
| `UserRepository.java`, `RefreshTokenRepository.java` e `entity/AuthUser.java` | JDBC para usuário e refresh token; record de domínio. | Adicionados em `e4460d7`. |
| `backend/src/main/java/com/jarvis/ai/auth/bootstrap/AdminUserInitializer.java` | Bootstrap único do administrador. | Adicionado em `e4460d7`; idempotência coberta em `8511da9`. |
| `backend/src/main/java/com/jarvis/ai/shared/config/JwtConfig.java` | Chave HMAC e `JwtEncoder`. | Adicionado em `e4460d7`; chave mínima de 32 bytes. |
| `backend/src/main/java/com/jarvis/ai/shared/config/SecurityConfig.java` | Password encoder, decoder, filtros, autorização, CSRF, CORS e Origin. | Adicionado em `e4460d7`; required claims extra adicionadas em `8511da9`. |
| `backend/src/main/java/com/jarvis/ai/shared/config/CorsConfig.java` | Origem/métodos/headers CORS para `/api/**`. | Código em `e4460d7`; registro documental de política no ADR-002 é de `dbbf7b4`. |
| `backend/src/main/resources/db/migration/V2__create_auth_tables.sql` | Tabelas de usuário e refresh tokens. | Adicionada em `e4460d7`, sem alteração posterior identificada. |
| [`auth.service.ts`](../../../frontend/src/app/auth/auth.service.ts), [`auth.guard.ts`](../../../frontend/src/app/auth/auth.guard.ts), [`auth.interceptor.ts`](../../../frontend/src/app/auth/auth.interceptor.ts) | Serviço, guard, interceptor, modelos e formulário de login. | Adicionados em `e4460d7`; testes de auth em `8511da9`. |

## Backend e frontend

- Backend: senha codificada BCrypt strength 12; `AuthService` usa JDBC repositories e transações para login/refresh/logout. `JwtEncoder` cria token HS256. Spring OAuth2 resource server autentica Bearer.
- Frontend: `auth.service.ts` guarda `accessToken` somente em campo privado em memória e usuário em signal; auth requests usam `withCredentials`. `auth.guard.ts` tenta refresh quando token está ausente. `auth.interceptor.ts` adiciona Bearer e, em 401 de request protegida com token presente, renova e tenta a chamada novamente. 403 é propagado sem refresh.
- Limites: guard protege rota Home, não toda a estrutura de componentes por si só; backend é a fronteira de autorização. O navegador não lê refresh HttpOnly; CSRF XSRF é acessível por cookie/header.

## Banco de dados e migrations

- Alteração necessária: sim, adicionada em T-02.
- Migration: V2 cria `jarvis.users` (UUID, email único, hash de senha, role, enabled, timestamps) e `jarvis.refresh_tokens` (UUID, FK user cascade, token_hash único, expiry, revoked_at, created_at) e índices por owner/expiry.
- Compatibilidade, dados existentes e rollback operacional: V1 mantém schema; V2 é incremental. V2 não foi editada posteriormente no histórico consultado. Estratégia de rollback operacional não foi encontrada.

## Contratos de API e integrações

- Endpoints: `GET /api/v1/auth/csrf`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`.
- Compatibilidade: auth routes são públicas para permitir sessão; `/me` e endpoints restantes exigem JWT. Login request valida email e não vazio; errors `INVALID_CREDENTIALS` 401 e `INVALID_REQUEST` 400.
- Timeouts/retries/idempotência/falhas: Angular compartilha uma solicitação de refresh concorrente via `shareReplay`; no backend a revogação condicional impede que dois refreshes do mesmo token tenham sucesso. Login não mostra rate limiter no código. Logout frontend limpa o estado mesmo se a chamada falhar.

## Segurança e privacidade

- Autenticação/autorização: sessão stateless; auth routes/health permitidos; qualquer outro request autenticado. Authorities vêm de `roles`, sem exigência por role nas regras atuais.
- Validação: HS256; chave configurada por `JARVIS_JWT_SECRET` com mínimo de 32 bytes. Inicialmente valida issuer/validade padrão; desde `8511da9` também subject UUID, roles não vazias e perfil email/nome.
- Segredos/logs: `LoginRequest.toString()` mascara senha; refresh raw não é persistido no banco; access token não é armazenado persistentemente pelo frontend. Não consultar nem incluir `.env`.
- Riscos de confiança: Origin é verificado somente nos POSTs `/api/v1/auth/**`; CSRF matcher é específico para refresh/logout. CORS usa origem configurada e credenciais. `SameSite=Strict` restringe cenários cross-site. CORS não substitui autenticação/CSRF.

## Compatibilidade e operação

- Compatibilidade com clientes/dados: refresh cookie em Path auth e validade de sete dias; novas instâncias precisam compartilhar o mesmo segredo JWT para validar tokens existentes. Não foi identificada estratégia de rotação de chave.
- Configuração e observabilidade: datasource, JWT, bootstrap admin, frontend origin e Secure cookie são parametrizados por variáveis; endpoints de auth não registram explicitamente payload/segredos no código consultado.
- Implantação e reversão: exigir `JARVIS_SECURE_COOKIE=true` em HTTPS; `SameSite=Strict` é restrição cross-site; V2 precisa estar aplicada. Procedimento de rollback não identificado.

## Estratégia de testes

| Cenário/requisito | Tipo de teste | Local | Evidência esperada |
|---|---|---|---|
| Login/refresh/rotation/logout, CSRF e Origin | Integração HTTP + PostgreSQL Testcontainers | `AuthFlowIntegrationTest` | Status, cookie e replay; teste existe desde `e4460d7`; execução não comprovada. |
| Credencial inválida/usuário desabilitado | Unitário e integração | `AuthServiceTest`, `AuthFlowIntegrationTest` | Exceção comum e 401; usuário desabilitado acrescido em `8511da9`. |
| Migration auth | Integração Testcontainers | `AuthMigrationIntegrationTest` | Tabelas V2 existem; execução não comprovada. |
| JWT expirado, assinatura, formato, issuer e claims | Integração | `AuthFlowIntegrationTest.rejectsExpiredBadSignatureMalformedAndInvalidClaimJwt` | 401; evolução de `8511da9`; execução não comprovada. |
| Refresh replay, hash e corrida concorrente | Integração PostgreSQL | testes de refresh em `AuthFlowIntegrationTest` | Só hash persistido, expirado/revogado rejeitado, uma renovação concorrente vence; adicionados em `8511da9`. |
| Cookie | Unitário + integrado | `AuthControllerCookieTest`, fluxo integrado | HttpOnly/Secure/SameSite/Path; execução não comprovada. |
| Guard/interceptor/serviço | Angular unitário | três arquivos `.spec.ts` em `frontend/src/app/auth` | Refresh, Bearer, erro 401/403, logout e estado em memória; adicionados em `8511da9`. |

## Riscos e mitigação

| Risco | Probabilidade/impacto | Mitigação/evidência |
|---|---|---|
| Access JWT continua aceito até expirar após logout | Confirmado pelo desenho stateless; até 15 minutos | Vida curta de 900 s; não há blacklist identificada. |
| Perda/alteração de `JARVIS_JWT_SECRET` invalida access tokens ativos | Operacional/alto | Segredo obrigatório e mínimo 32 bytes; não há rotação multi-key. |
| Cookie refresh não é Secure por default | Confirmado em configuração default false | README recomenda habilitar sob HTTPS; cookie unit test cobre Secure true, teste de integração default espera Secure ausente. |
| Refresh cross-site não funciona com SameSite Strict | Limitação da configuração | Publicação same-site/same-origin ou decisão arquitetural posterior; ADR-002 registra o limite CORS/cookie. |
| Logout em falha de rede limpa apenas estado Angular | Possível pela cadeia catchError→clear | Cookie/revogação do backend só muda se a request chegar; não há teste de falha de logout encontrado. |
| Regras por role e controles contra tentativa de senha não aparecem | Lacuna do estado atual | Sem autorização de role, rate limit de login ou lockout identificados; registrar como lacuna, sem atribuir requisitos inexistentes. |
| Ausência de prova de execução dos testes históricos | Confirmado como lacuna documental | Não declarar aprovação; commits comprovam arquivos, não resultados. |

## Decisões técnicas

- Decisões que exigem ADR: ADR-001 (monólito modular) antecede T-02. ADR-002 (política CORS atual) foi registrado em `dbbf7b4`, depois; não é ADR original da T-02.
- Decisões reversíveis: segredo HMAC, validade, cookie flags, métodos CORS e estratégia de armazenamento podem ser alterados com análise de compatibilidade e segurança.
- Questões em aberto: spec/plano aprovados; evidências de execução; estratégia de revogação de access JWT; requisito de autorização granular e multiusuário.

## Aprovação

- Plano aprovado por: Não comprovado.
- Data: Não comprovada.
- Condições: plano é reconstrução; nenhuma aprovação histórica é inferida.
- Autorização da próxima fase (Tasks): Não aplicável; este documento não autoriza T-03 ou implementação.
