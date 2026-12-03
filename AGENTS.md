# Instruções para agentes — Personal AI Agent Jarvis

## Contexto e arquitetura confirmada

O Jarvis é um assistente pessoal por voz acessado pelo navegador. O repositório contém um backend Spring Boot organizado como monólito modular, um frontend Angular independente, PostgreSQL com migrations Flyway e testes Java/Angular.

- Backend: Java 21, Spring Boot 4.1.2, Spring MVC, Spring Security, Spring JDBC e Flyway. O Maven não tem wrapper no repositório.
- Frontend: Angular 22 (CLI 22.2.5 no lockfile), TypeScript 6.0.3, RxJS 7.8.2 e Vitest 5.1.0.
- Banco local: PostgreSQL 17 (`postgres:17-alpine` no Compose e nos testes de integração).
- Voz: backend protegido prepara uma credencial efêmera da OpenAI; o browser usa WebRTC diretamente com a OpenAI. A chave permanente da API permanece no backend.
- O Compose em `infrastructure/docker-compose.yml` inicia PostgreSQL. Não inicia backend ou frontend.

Organização atual:

- `backend/src/main/java/com/jarvis/ai/auth`: autenticação e usuários.
- `backend/src/main/java/com/jarvis/ai/conversation`: conversas, mensagens, preparação de turnos e seleção de contexto.
- `backend/src/main/java/com/jarvis/ai/memory`: CRUD e consulta de memórias de longo prazo.
- `backend/src/main/java/com/jarvis/ai/voice`: credenciais e integração HTTP com OpenAI Realtime.
- `backend/src/main/java/com/jarvis/ai/shared`: segurança, configuração e saúde.
- `backend/src/main/resources/db/migration`: migrations Flyway versionadas.
- `frontend/src/app/auth`, `conversations` e `voice`: interface e serviços Angular para autenticação, histórico e voz.
- `infrastructure/`, `docs/`, `prompts/` e `scripts/`: Compose, documentação, solicitações de trabalho e script de scaffold.

Consulte `README.md`, `docs/architecture/overview.md` e `docs/development-workflow.md` antes de propor mudanças.

## Regras de engenharia

- Aplique SOLID e DRY com proporcionalidade. Prefira responsabilidades explícitas, baixo acoplamento e soluções simples que se ajustem aos padrões existentes.
- Preserve as camadas atuais: controllers tratam HTTP; services concentram regras; repositories acessam dados; DTOs definem contratos; domínios representam conceitos do negócio.
- Mantenha nomes e organização coerentes com o módulo afetado. Evite abstrações genéricas sem necessidade concreta.
- Valide entradas nas fronteiras, trate erros de forma consistente e registre somente informações operacionais necessárias.
- Escreva código que permita testes unitários e de integração. Atualize testes relevantes quando o comportamento mudar.
- Não introduza dependências, frameworks, serviços ou infraestrutura sem especificação, plano e aprovação explícitos.

## Backend, segurança e dados

- Use Spring JDBC e SQL explícito conforme os repositórios existentes. Não introduza JPA/Hibernate, Redis, Kafka ou outra infraestrutura sem aprovação.
- Obtenha o proprietário de dados exclusivamente do principal autenticado. Nunca aceite `userId`, propriedade ou autorização como verdade quando enviados pelo frontend.
- Aplique isolamento por proprietário nas consultas, alterações e exclusões. Preserve os contratos das APIs existentes, salvo mudança especificada e aprovada.
- Mantenha access tokens, refresh cookies, senhas e credenciais fora de logs, respostas indevidas e arquivos versionados. O access token do frontend permanece em memória; o refresh token usa cookie HttpOnly conforme a implementação existente.
- A chave permanente da OpenAI é exclusiva do backend. A credencial efêmera é disponibilizada ao browser somente para o fluxo WebRTC existente.
- Valide autorização em todos os endpoints protegidos e considere CSRF/origin nos fluxos baseados em cookies.
- Use PostgreSQL e Flyway para mudanças de schema. Crie uma migration nova para cada alteração necessária; nunca edite uma migration já aplicada. Considere dados existentes, constraints, índices, concorrência e rollback operacional.
- Use testes de integração com Testcontainers/PostgreSQL quando apropriado. Alguns testes são desabilitados sem Docker, mas outros iniciam containers diretamente; Docker é necessário para validar a suíte de integração completa. Registre testes ignorados ou falhos e não declare cobertura que não foi executada.

## Frontend Angular

- Siga a organização Angular e os padrões standalone, signals, RxJS e HttpClient encontrados no código.
- Separe apresentação, estado de tela, acesso HTTP e ciclo de vida WebRTC conforme os serviços existentes.
- Não persista tokens em localStorage ou sessionStorage. Trate erros de rede e autenticação sem ocultar a causa operacional do usuário.
- Preserve acessibilidade, estados de carregamento/erro/vazio e proteção contra respostas assíncronas obsoletas.
- Use os scripts existentes no `frontend/package.json`; não documente nem invoque scripts que não estejam declarados.

## Voz, OpenAI Realtime e WebRTC

- Preserve a comunicação WebRTC direta entre browser e OpenAI. O backend cria a credencial efêmera e prepara/persiste contexto e transcrições; não recebe áudio nem SDP pelo fluxo documentado.
- Não exponha nem registre a chave permanente da OpenAI. Não armazene áudio, client secrets, SDP ou tokens em histórico, logs ou armazenamento do browser.
- Respeite cancelamento e identidade de cada tentativa/sessão. Uma tentativa antiga não pode alterar o estado de uma sessão nova.
- Ao encerrar ou falhar uma sessão, libere tracks do microfone, peer connection, data channel, elemento de áudio e callbacks/listeners correspondentes.
- Persista apenas transcrições conforme o protocolo implementado, com autorização e idempotência do backend. Texto informado pelo browser não constitui prova criptográfica de origem OpenAI.
- Não altere o ciclo de voz incidentalmente ao realizar mudanças documentais ou não relacionadas.

## Testes e validação

Nenhuma etapa pode ser declarada concluída sem evidências reais. Use comandos coerentes com os arquivos de configuração:

- Backend: no diretório `backend`, `mvn test`; use `mvn clean verify` quando o escopo exigir validação completa.
- Frontend: no PowerShell Windows, no diretório `frontend`, `npm.cmd test -- --watch=false` e `npm.cmd run build`.
- Registre comando, diretório, resultado, contagem quando disponível, testes ignorados e limitações ambientais.
- Se o runner não iniciar, descreva a falha e marque a validação como não executada; nunca como aprovada.
- Para mudanças de aplicação, valide também os critérios de aceitação da especificação e revise o diff.

## Git e preservação do workspace

- Execute `git status --short` antes de editar e identifique alterações preexistentes.
- Preserve integralmente alterações do usuário. Não sobrescreva arquivos fora do escopo nem use comandos destrutivos para “limpar” o workspace.
- Não normalize finais de linha em arquivos preexistentes; respeite CRLF quando encontrado.
- Não inclua `.env`, segredos, artefatos de build ou arquivos locais indevidos.
- Não faça commits automaticamente. Ao fechar uma etapa, pode sugerir uma mensagem Conventional Commit sem executá-la.

## Processo SDD obrigatório

Siga `Specify → Plan → Tasks → Implement → Validate → Close`, conforme `docs/development-workflow.md`:

1. Analise o problema e o estado atual do código.
2. Prepare a especificação e critérios verificáveis.
3. Aguarde aprovação explícita do usuário antes de preparar/avançar para a fase seguinte.
4. Prepare o plano técnico e aguarde aprovação.
5. Decomponha em tarefas verificáveis e aguarde aprovação para implementação.
6. Implemente somente o escopo aprovado.
7. Execute validações e registre evidências reais.
8. Apresente o relatório de fechamento e aguarde aprovação antes de iniciar outra fase.

Não avance automaticamente entre fases. Para bugs pequenos, use documentação proporcional ao risco, sem dispensar critérios de aceitação, validação e aprovação explícita da implementação.
