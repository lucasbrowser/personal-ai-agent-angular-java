# Arquitetura atual — Jarvis

## Visão geral

O Jarvis é um monólito modular Spring Boot com frontend Angular independente e PostgreSQL. A infraestrutura local em `infrastructure/docker-compose.yml` executa PostgreSQL; backend e frontend são iniciados separadamente. Tecnologias e versões declaradas estão no [README raiz](../../README.md).

```text
Browser / Angular ── HTTP + JWT ──> Spring Boot API ── Spring JDBC ──> PostgreSQL
        │                                  │
        └──── WebRTC com credencial ──────> OpenAI Realtime
```

O backend cria uma credencial efêmera de voz com a chave permanente protegida no servidor. O browser estabelece WebRTC diretamente com OpenAI Realtime. Áudio e SDP não passam pelos endpoints Jarvis desse fluxo.

## Módulos do backend

Os pacotes sob `com.jarvis.ai` são organizados por domínio:

- `auth`: login, refresh/logout, JWT e usuários.
- `conversation`: conversas, mensagens, preparação de turnos e seleção de mensagens recentes para contexto.
- `memory`: operações de memória de longo prazo e busca de memórias ativas para contexto.
- `voice`: validação de sessões, limite de criação de credenciais efêmeras e cliente HTTP OpenAI Realtime.
- `shared`: segurança, CORS, configuração JWT e endpoint de saúde.

Controllers expõem endpoints e obtêm identidade do principal JWT. Services coordenam regras de negócio e autorização por proprietário. Repositories usam Spring JDBC e SQL explícito. DTOs formam os contratos HTTP. O backend não usa JPA.

## Frontend

O frontend standalone está em `frontend/src/app/`:

- `auth`: login, guard, interceptor e serviço de autenticação.
- `conversations`: lista/histórico e seleção de conversa.
- `voice`: serviços de conversa, sessão, eventos e WebRTC, adapter do browser e componente de voz.

HttpClient usa `/api`; `frontend/proxy.conf.json` encaminha chamadas de desenvolvimento à API local. O access token é mantido em memória. A seleção de conversa pode ser restaurada pelo ID salvo no browser, mas a lista autenticada valida que a conversa pertence ao usuário antes de abrir seu histórico.

## Autenticação e segurança

1. O browser obtém token CSRF e envia login.
2. O backend valida origem e credenciais, retorna access token e define refresh token em cookie HttpOnly.
3. O frontend mantém access token em memória e o interceptor envia Bearer nas chamadas protegidas.
4. O guard tenta refresh após recarga; refresh rotaciona o token em cookie e exige CSRF.
5. Endpoints de domínio derivam o usuário do subject JWT e limitam consultas e escritas ao proprietário.

O backend usa sessão stateless, valida claims JWT e configura CORS para a origem do frontend. A decisão atual mantém permitidos `GET`, `POST` e `OPTIONS`; endpoints `PUT` e `DELETE` existem, mas não são usados pelos serviços Angular identificados e não foram liberados para chamadas cross-origin. Publicar frontend e API na mesma origem evita essa limitação. O refresh cookie usa `SameSite=Strict`, que pode impedir seu envio em cenários cross-site; o cookie seguro deve ser habilitado em HTTPS. Consulte [ADR-002 — política CORS](../decisions/ADR-002-cors-policy.md). Não existe cadastro público no código atual.

## Fluxo de voz e Realtime

1. O frontend solicita acesso ao microfone e escolhe uma conversa; se nenhuma estiver selecionada, o fluxo cria uma conversa.
2. O browser chama `POST /api/v1/voice/sessions` com o ID da conversa e JWT.
3. O backend valida a propriedade da conversa, aplica rate limit em memória e solicita client secret efêmero à OpenAI usando a chave permanente.
4. O browser cria PeerConnection e DataChannel e negocia diretamente com OpenAI Realtime.
5. Eventos finais de transcrição do usuário são enviados a `POST /api/v1/conversations/{id}/voice-turns`; o backend persiste o texto e retorna mensagens recentes e memórias relevantes dentro dos limites configurados.
6. O browser insere o contexto na sessão. Transcrições finais do assistente são submetidas ao endpoint de assistant transcripts e só aparecem no histórico após confirmação do backend.

O estado WebRTC é temporário e separado do histórico PostgreSQL. O frontend deve invalidar tentativas canceladas, isolar eventos por sessão e liberar tracks do microfone, PeerConnection, DataChannel e elemento de áudio ao encerrar. Não há prova criptográfica de que transcrições reportadas pelo browser vieram da OpenAI. O backend recebe texto e chave externa para persistência, não áudio ou SDP.

## Conversas, mensagens e memória

- Conversas e mensagens pertencem a um usuário autenticado; consultas e gravações filtram pelo ID do principal.
- A timeline de mensagens é ordenada cronologicamente por `created_at` e ID.
- Mensagens finais de usuário e assistente têm role/source determinados ou validados no backend. Identificadores externos e índice único parcial dão idempotência às gravações com chave.
- O endpoint de preparação de turno persiste transcrição do usuário e retorna contexto limitado por contagem de mensagens, contagem de memórias e orçamento aproximado de caracteres.
- Memórias têm CRUD e podem ser incluídas na seleção de contexto. A criação atual é `USER_PROVIDED`; não há extração automática implementada.

## Persistência e migrations

O datasource usa PostgreSQL e Spring JDBC. Flyway aplica migrations em `backend/src/main/resources/db/migration/`:

- `V1`: schema `jarvis`.
- `V2`: usuários e refresh tokens.
- `V3`: conversas, mensagens e memórias de longo prazo.

Alterações de schema devem ser novas migrations compatíveis com os dados existentes; não altere arquivos de migration já aplicados. As tabelas incluem constraints e índices para propriedade, timeline e deduplicação.

## Limites de responsabilidade

- O browser controla interface, permissão do microfone, conexão WebRTC e recepção de eventos Realtime.
- O backend controla identidade, autorização, criação de client secrets, persistência, idempotência e seleção do contexto a partir dos dados do usuário.
- PostgreSQL é o histórico persistente; uma sessão Realtime não substitui conversas e mensagens armazenadas.
- O Compose local fornece apenas PostgreSQL. Inicialização e validação estão documentadas no [README](../../README.md).

## Documentação relacionada

- [ADR-001 — monólito modular](../decisions/ADR-001-modular-monolith.md)
- [ADR-002 — política CORS](../decisions/ADR-002-cors-policy.md)
- [Processo de desenvolvimento SDD](../development-workflow.md)
- [Índice SDD](../../specs/README.md)
- [T-01 — Fundação](../../specs/features/T-01-foundation/spec.md): base inicial do projeto.
- [T-02 — Autenticação e segurança](../../specs/features/T-02-authentication/spec.md): identidade usada pelas funcionalidades posteriores.
- [T-03 — Voz Realtime](../../specs/features/T-03-realtime-voice/spec.md): integração inicial de voz; persistência e retomada são evoluções posteriores.
- [T-04 — Conversas e memória](../../specs/features/T-04-conversation-memory/spec.md): persistência e histórico, com evolução do fluxo de voz T-03.
