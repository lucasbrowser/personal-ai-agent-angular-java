# TASKS-T-02 — Autenticação e segurança

## Referências e estado geral

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- Status: Reconstruído retrospectivamente a partir dos commits `e4460d7` e `8511da9` e de evoluções posteriores identificáveis.
- Aprovação para implementação: Não comprovada; tarefas abaixo não constituem autorização.

> Os identificadores abaixo foram criados para organização retrospectiva; não são IDs recuperados de uma lista de tarefas original.

## Tarefas

| ID | Descrição e resultado | Dependências | Arquivos/módulos | Critério verificável | Testes exigidos | Estado | Evidências/classificação histórica |
|---|---|---|---|---|---|---|---|
| T-02.1 | Criar persistência de usuário e refresh token. | T-01/V1 | migration V2, `AuthUser`, `UserRepository`, `RefreshTokenRepository` | Usuários e hashes refresh têm chaves/constraints e consultas JDBC. | Migration integração. | Concluída | Implementação inicial comprovada: V2 e repositórios em `e4460d7`; execução do teste não comprovada. |
| T-02.2 | Implementar bootstrap do administrador e autenticação por email/senha. | T-02.1 | `AdminUserInitializer`, `AuthService`, `LoginRequest`, `UserResponse` | Admin configurado é criado se ausente; login válido emite sessão e credenciais inválidas falham genericamente. | AuthService e AuthFlow. | Concluída | Implementação inicial comprovada em `e4460d7`; idempotência/não substituir senha testada posteriormente em `8511da9`. |
| T-02.3 | Emitir e validar access JWT. | T-02.2 | `JwtConfig`, `SecurityConfig`, `AuthService` | HS256, issuer, validade, subject e claims do perfil. | JWT inválido/expirado rejeitado. | Concluída | HS256, issuer/expiração e emissão inicial em `e4460d7`; subject UUID, roles/profile validators são evolução posterior `8511da9`. |
| T-02.4 | Implementar refresh token rotativo e logout. | T-02.1, T-02.2 | `AuthService`, `RefreshTokenRepository`, `AuthController` | Hash persisted, refresh expirado/revogado/reutilizado rejeitado; logout revoga token. | Fluxo integrado e corrida concorrente. | Concluída | Rotação/revogação inicial em `e4460d7`; hash/replay/corrida ampliados em `8511da9`. |
| T-02.5 | Proteger transporte de refresh com cookie, CSRF, Origin e CORS. | T-02.3, T-02.4 | `AuthController`, `SecurityConfig`, `CorsConfig`, application config | Cookie HttpOnly/Strict/Path; CSRF e Origin respeitados; endpoints privados exigem JWT. | Cookie, CSRF, Origin, 401/403. | Concluída | Implementação inicial comprovada em `e4460d7`; teste específico de cookie e cobertura ampliada em `8511da9`; ADR-002 documental é posterior. |
| T-02.6 | Integrar autenticação Angular: login, token em memória, guard, refresh e interceptor. | Contratos backend | [`auth.service.ts`](../../../frontend/src/app/auth/auth.service.ts), [`auth.guard.ts`](../../../frontend/src/app/auth/auth.guard.ts), [`auth.interceptor.ts`](../../../frontend/src/app/auth/auth.interceptor.ts), routes/config | Reload tenta refresh; chamadas autenticadas recebem Bearer; 401 renova uma vez e 403 não é renovado. | Serviço, guard e interceptor Angular. | Concluída | Implementação inicial comprovada em `e4460d7`; specs unitárias adicionadas em `8511da9`. |
| T-02.7 | Ampliar cobertura de regressão e documentar operação de autenticação. | T-02.1 a T-02.6 | Testes de auth, README/env docs | Casos de cookies, CSRF, Origin, JWT, concorrência e inicialização contemplados; execução registrada. | Maven/Angular/Testcontainers. | Parcialmente comprovada | Arquivos de teste e README existem; `8511da9` adiciona hardening/cobertura. Não foi encontrado resultado histórico de execução; não há documentação de segurança dedicada. |

## Ordem e observações

O código permite inferir dependências funcionais entre persistência, login, emissão JWT e transporte de refresh, mas não a sequência real executada. Os commits identificam a implementação inicial (`e4460d7`) e o hardening (`8511da9`); commits posteriores de voz acrescentaram três cenários de sessão Realtime à classe de autenticação, fora desta lista de tarefas T-02. Não foi localizada aprovação de Tasks ou validação executada.

## Aprovação

- Tarefas aprovadas por: Não comprovado.
- Data: Não comprovada.
- Escopo autorizado: Nenhuma execução futura é autorizada por esta reconstrução.
- Restrições: não atribuir hardening posterior à versão inicial e não misturar testes de voz com T-02.
