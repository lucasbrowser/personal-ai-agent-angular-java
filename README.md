# Personal AI Agent — Jarvis

Assistente pessoal por voz acessado pelo navegador. O projeto combina backend Spring Boot modular, SPA Angular e PostgreSQL para autenticação, conversas, transcrições e memórias.

## Estado atual do projeto

Os itens abaixo estão presentes no código atual. Esta descrição não substitui a validação de cada ambiente e não afirma que todos os testes foram executados recentemente.

- **Fundação:** backend Spring Boot, endpoint de saúde, migrations Flyway, PostgreSQL local via Compose e frontend Angular.
- **Autenticação e segurança:** login, JWT, refresh token em cookie HttpOnly, rotação/revogação, CSRF, validação de origem e usuário inicial configurado no ambiente. Não há cadastro público.
- **Voz Realtime:** backend autenticado solicita credencial efêmera à OpenAI; o browser conecta diretamente por WebRTC.
- **Conversas e histórico:** APIs para criar/listar/consultar conversas e mensagens, além da interface para recuperar, selecionar e exibir histórico.
- **Transcrições e contexto:** persistência de transcrições finais de usuário e assistente, preparação de turnos e seleção limitada de mensagens recentes e memórias.
- **Memória de longo prazo:** CRUD de memórias fornecidas pelo usuário e inclusão de memórias ativas no contexto. Não há extração automática de memórias das conversas.

As reconstruções retrospectivas T-01 a T-04 estão documentadas no [índice SDD](specs/README.md). Elas descrevem o escopo histórico com base nas evidências disponíveis e não são especificações originais. Os documentos identificam validações sem evidência histórica de execução; a presença de testes não significa que tenham sido executados ou aprovados.

## Arquitetura e estrutura

- `backend/`: aplicação Java por domínios `auth`, `conversation`, `memory`, `voice` e `shared`.
- `frontend/`: aplicação Angular standalone; áreas `auth`, `conversations` e `voice`.
- `infrastructure/`: Docker Compose que inicia PostgreSQL local.
- `docs/`: arquitetura, decisões ADR e fluxo de desenvolvimento.
- `specs/`: constituição e templates do processo SDD.
- `prompts/`: solicitações de trabalho; um prompt não comprova que a tarefa foi executada ou validada.
- `scripts/`: scaffold PowerShell do frontend, usado apenas se a pasta ainda estiver vazia.

O Docker Compose atual inicia somente o banco. `backend/Dockerfile` define uma imagem de runtime do backend, mas não é usada pelo Compose de desenvolvimento.

## Tecnologias e versões verificadas nos arquivos versionados

| Tecnologia | Versão/declaração |
|---|---|
| Java | 21 (`backend/pom.xml`) |
| Spring Boot | 4.1.2 (parent Maven) |
| PostgreSQL | 17 (`postgres:17-alpine`) |
| Angular CLI | 22.2.5 no lockfile; Angular Core 22.2.4 resolvido |
| Node.js | `^22.22.3 || ^24.15.0 || >=26.0.0`, conforme engines do Angular CLI bloqueado |
| npm | `npm@11.19.1` no `packageManager` |
| TypeScript / RxJS / Vitest | 6.0.3 / 7.8.2 / 5.1.0 no lockfile |
| Flyway | Declarado via Spring Boot; versão não fixada diretamente no POM |

O repositório não inclui Maven Wrapper. Maven 3.9+ é a recomendação documentada, mas o POM não fixa essa versão.

## Pré-requisitos

- JDK 21.
- Maven instalado (3.9+ recomendado pela documentação atual).
- Node.js em uma faixa compatível indicada acima e npm compatível com o lockfile.
- Docker com Docker Compose para PostgreSQL local e testes de integração com Testcontainers.

## Configurar ambiente

Os comandos seguintes são para PowerShell na raiz. `.env` é local e ignorado pelo Git. Copie `.env.example` e substitua valores ilustrativos localmente. Nunca inclua credenciais reais em documentos, código frontend ou commits.

### Iniciar PostgreSQL

```powershell
Copy-Item .env.example .env
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d
docker compose -f infrastructure/docker-compose.yml ps
```

Aguarde PostgreSQL ficar `healthy`. Para parar o serviço: `docker compose --env-file .env -f infrastructure/docker-compose.yml down`.

### Variáveis do backend

O Spring Boot não carrega `.env` automaticamente. Configure as variáveis no processo que executa o backend.

| Variável | Obrigatoriedade e finalidade |
|---|---|
| `JARVIS_JWT_SECRET` | Obrigatória; mínimo de 32 bytes. |
| `JARVIS_ADMIN_EMAIL` | Obrigatória para inicialização do usuário administrador. |
| `JARVIS_ADMIN_PASSWORD` | Obrigatória; mínimo de 12 caracteres. |
| `OPENAI_API_KEY` | Obrigatória para as propriedades Realtime; permanece somente no backend. |
| `JARVIS_FRONTEND_ORIGIN` | Origem permitida para frontend/CORS e validação de origem. |
| `JARVIS_SECURE_COOKIE` | Define cookie seguro; habilitar com HTTPS. |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Configuram datasource PostgreSQL; a aplicação possui defaults locais. |
| `SERVER_PORT` | Porta do backend; default definido pela aplicação. |
| `OPENAI_REALTIME_MODEL`, `OPENAI_REALTIME_VOICE` | Modelo e voz Realtime; defaults na configuração Spring. |
| `OPENAI_REALTIME_CLIENT_SECRET_TTL_SECONDS` | Validade da credencial efêmera; validação de 10 a 7200 segundos. |
| `OPENAI_REALTIME_CONNECT_TIMEOUT`, `OPENAI_REALTIME_RESPONSE_TIMEOUT` | Timeouts HTTP da integração OpenAI. |
| `JARVIS_VOICE_SESSIONS_PER_MINUTE` | Limite local de criação de credenciais por usuário. |
| `JARVIS_CONTEXT_MAX_RECENT_MESSAGES`, `JARVIS_CONTEXT_MAX_MEMORIES`, `JARVIS_CONTEXT_MAX_CHARACTERS` | Limites de seleção do contexto. |

Para carregar entradas do `.env` no processo atual do PowerShell, use o procedimento documentado para desenvolvimento local:

```powershell
Get-Content .env | Where-Object { $_ -match '^[A-Z_][A-Z0-9_]*=' } | ForEach-Object {
  $name, $value = $_ -split '=', 2
  [Environment]::SetEnvironmentVariable($name, $value, 'Process')
}
```

Não imprima o ambiente ou o conteúdo do `.env` em logs/relatórios.

## Executar backend

Na raiz, carregue as variáveis no processo conforme acima. Em seguida:

```powershell
Set-Location backend
mvn clean verify
mvn spring-boot:run
```

Para executar somente os testes Maven, use `mvn test` em `backend/`. Endpoints de saúde: `GET http://localhost:8080/api/v1/health` e `GET http://localhost:8080/actuator/health`.

## Executar frontend

Em outro terminal PowerShell:

```powershell
Set-Location frontend
npm ci
npm start
```

A aplicação fica em `http://localhost:4200`. `frontend/proxy.conf.json` encaminha `/api` para o backend local. Use localhost ou HTTPS para permissão do microfone. Em produção, publique API e frontend sob a mesma origem; se usar origens distintas, a configuração CORS atual também precisa permitir os métodos usados pelos endpoints.

## Testes e build

Em PowerShell Windows, no diretório `frontend/`:

```powershell
npm.cmd test -- --watch=false
npm.cmd run build
```

O script `test` usa o builder de testes Angular com Vitest; `build` usa Angular CLI e a configuração de produção é padrão. No diretório `backend/`:

```powershell
mvn test
mvn clean verify
```

Alguns testes Testcontainers são desabilitados quando Docker não está disponível; outros iniciam containers diretamente. Docker é necessário para validar a suíte de integração completa. Sempre informe a execução real, testes ignorados e limitações; a existência dos testes não comprova aprovação.

## Autenticação, voz e persistência

Access tokens são mantidos em memória no Angular. Refresh tokens são entregues em cookie HttpOnly e armazenados como hash no banco. A API deriva o proprietário do JWT e valida propriedade para dados de conversa/memória.

O backend usa a chave permanente OpenAI para criar credenciais efêmeras. O browser usa a credencial efêmera na conexão WebRTC direta com OpenAI Realtime. O backend não recebe áudio nem SDP nesse fluxo. O texto final reportado pelo browser é validado e persistido pelo backend com role/source e proprietário definidos pelo servidor e deduplicação por chave externa; isso não comprova criptograficamente que a transcrição veio da OpenAI.

PostgreSQL guarda usuários, refresh tokens, conversas, mensagens e memórias. Flyway mantém migrations em `backend/src/main/resources/db/migration/`; novas mudanças de schema devem criar migration nova, sem alterar migrations já aplicadas.

## Documentação e processo SDD

- [Visão da arquitetura](docs/architecture/overview.md)
- [ADR-001 — monólito modular](docs/decisions/ADR-001-modular-monolith.md)
- [ADR-002 — política CORS](docs/decisions/ADR-002-cors-policy.md)
- [Fluxo de desenvolvimento SDD](docs/development-workflow.md)
- [Índice SDD e templates](specs/README.md)
- [Constituição do projeto](specs/constitution.md)

Para propor trabalho, comece pela especificação, aguarde aprovação, prepare plano e tarefas e obtenha autorização antes de implementar. Valide critérios com evidências reais e preserve alterações preexistentes. O roadmap de funcionalidades futuras não está definido neste README.
