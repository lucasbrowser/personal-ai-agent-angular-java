# SPEC-T-01 — Fundação do Jarvis

## Identificação e status

- ID: T-01
- Status: Concluído como reconstrução documental; não representa aprovação histórica.
- Tipo: reconstrução retrospectiva
- Responsável: Não comprovado nos artefatos da T-01.
- Data e revisão: Reconstrução realizada após o commit `d45e680`; não é a data da especificação original.
- Proveniência das informações: reconstrução retrospectiva baseada principalmente no snapshot `d45e680` e em arquivos atuais do repositório.

> Este documento não é a especificação original da T-01. O README incluído em `d45e680` registra um escopo T-01; não foram encontrados nesse snapshot artefatos SDD originais de spec, plano, tarefas ou validação.

## Contexto e problema

O projeto precisava de uma base executável para evoluir um assistente pessoal por voz no navegador. O README do snapshot `d45e680` identifica como escopo inicial a estrutura do repositório, backend Spring Boot, health check, PostgreSQL via Docker Compose, migration inicial Flyway, teste unitário inicial e script de geração do frontend Angular. O mesmo README deixa autenticação, OpenAI, WebRTC, histórico e memória para etapas posteriores.

Evidências: [`README.md`](../../../README.md) (o escopo histórico foi conferido em `git show d45e680:README.md`), [`backend/pom.xml`](../../../backend/pom.xml), [`infrastructure/docker-compose.yml`](../../../infrastructure/docker-compose.yml) e [`scripts/init-frontend.ps1`](../../../scripts/init-frontend.ps1).

## Objetivos

- Estabelecer a estrutura inicial do repositório e uma aplicação backend Spring Boot.
- Disponibilizar endpoints básicos de saúde para a aplicação e o Actuator.
- Configurar PostgreSQL local persistente em Docker Compose e Flyway com schema inicial.
- Incluir um teste unitário inicial do health controller.
- Disponibilizar um script PowerShell para gerar o scaffold Angular standalone.

## Fora de escopo

- Autenticação, usuários e autorização.
- Integração OpenAI, WebRTC, microfone e fluxos de voz.
- Conversas, mensagens, histórico e memórias de domínio.
- Comunicação Angular com endpoints de negócio do backend.
- Qualquer afirmação de que os comandos de build, testes ou infraestrutura foram executados com sucesso.

O README em `d45e680` lista autenticação, integração OpenAI, WebRTC, histórico e memória como etapas seguintes.

## Usuários e cenários

| Usuário/ator | Cenário | Resultado esperado |
|---|---|---|
| Desenvolvedor | Inicia o backend local | Aplicação Spring Boot sobe na porta configurada e expõe health checks. |
| Desenvolvedor | Inicia a infraestrutura local | PostgreSQL fica disponível e seu volume nomeado preserva os dados entre reinícios do container. |
| Desenvolvedor | Executa a aplicação com Flyway | Migration inicial cria o schema `jarvis`. |
| Desenvolvedor frontend | Gera/inicia o frontend Angular | Projeto Angular standalone fica disponível em `localhost:4200`; integração de negócio com API não faz parte deste escopo. |

## Estado atual do sistema

- Comportamento confirmado no snapshot de fundação: existe uma aplicação Java Spring Boot, health controller, configuração datasource/Flyway, migration V1, Compose PostgreSQL, teste unitário do health controller, scaffold Angular e script PowerShell.
- Evidências: commit `d45e680` (`chore: bootstrap Jarvis personal AI agent workspace`), incluindo o README com a seção “Escopo da T-01”; arquivos citados nas tabelas deste documento.
- Evolução posterior: a aplicação atual contém autenticação, conversas, memória, voz, CORS e proxy Angular. Esses recursos não são atribuídos à T-01. O próprio `d45e680` declara os principais domínios posteriores fora do escopo.
- Lacunas: não há registro de execução dos comandos da fundação, nem evidência de implantação, validação manual ou resultados de build/teste. O commit delimita o escopo, mas não comprova que seus comandos de validação foram executados.

## Requisitos funcionais

| ID | Requisito | Proveniência (confirmado/hipótese/proposta) | Prioridade |
|---|---|---|---|
| FR-01 | O repositório deve conter uma aplicação backend Spring Boot inicializável. | Confirmado pelo escopo do README em `d45e680` e pela classe `JarvisApplication`. | Alta |
| FR-02 | O backend deve expor `GET /api/v1/health` com estado da aplicação e timestamp. | Confirmado por `HealthController` e README em `d45e680`. | Alta |
| FR-03 | O backend deve expor health do Actuator conforme a configuração inicial. | Confirmado pelo README e `application.yml` em `d45e680`. | Média |
| FR-04 | A infraestrutura local deve iniciar PostgreSQL por Docker Compose com volume persistente e healthcheck. | Confirmado por `infrastructure/docker-compose.yml` em `d45e680`. | Alta |
| FR-05 | Flyway deve aplicar uma migration inicial que crie o schema `jarvis`. | Confirmado por `application.yml` e `V1__create_initial_schema.sql` em `d45e680`. | Alta |
| FR-06 | Deve existir um teste unitário inicial para o health controller. | Confirmado pelo README e `HealthControllerTest` em `d45e680`; execução histórica não comprovada. | Média |
| FR-07 | Deve existir um script PowerShell para gerar o frontend Angular standalone, strict, com routing e SCSS. | Confirmado pelo README e `scripts/init-frontend.ps1` em `d45e680`; execução histórica do script não comprovada isoladamente. | Média |

## Requisitos não funcionais

| ID | Requisito mensurável/verificável | Proveniência | Método de validação |
|---|---|---|---|
| NFR-01 | Backend usa Java 21 e Spring Boot 4.1.2. | Confirmado no POM e README do snapshot `d45e680`. | Inspecionar propriedades e parent no POM; verificar inicialização com JDK compatível. |
| NFR-02 | Banco de desenvolvimento usa PostgreSQL 17 e preserva dados em volume nomeado. | Confirmado no Compose do snapshot `d45e680`. | Inspecionar imagem/volume e validar reinício local; execução histórica não comprovada. |
| NFR-03 | Frontend usa Angular 22, modo standalone e compilação TypeScript strict conforme o comando de scaffold. | Confirmado no README/script do snapshot `d45e680`. | Inspecionar script/configuração e gerar/buildar o frontend; execução histórica não comprovada. |
| NFR-04 | Configuração do banco permite sobrescrever URL, usuário e senha por variáveis de ambiente. | Confirmado em `application.yml` de `d45e680`. | Inspecionar placeholders e iniciar com ambiente configurado; execução histórica não comprovada. |

## Segurança e privacidade

- Identidade, autenticação e autorização: não pertenciam à T-01; o README de `d45e680` as deixa para etapas posteriores.
- Isolamento e propriedade dos dados: não aplicável ao escopo inicial sem usuários ou dados de domínio.
- Dados sensíveis, retenção e logs: o banco usa variáveis de ambiente para credenciais; o valor de desenvolvimento configurado no snapshot não constitui configuração de produção. Nenhuma conclusão sobre operação segura em produção é comprovada.
- Entradas e integrações externas: PostgreSQL local via Compose; não há integração OpenAI ou fluxo de voz no snapshot inicial.
- Ameaças ou limites de confiança: não há evidência de requisitos de segurança específicos da T-01 além da configuração por ambiente. Não extrapolar as proteções adicionadas em etapas posteriores.

## Contratos e integrações

- APIs/eventos/formatos envolvidos: `GET /api/v1/health`; endpoint de saúde Actuator habilitado pelo Spring Boot.
- Compatibilidade necessária: execução local indicada pelo README histórico em backend e Angular, com PostgreSQL iniciado via Compose.
- Sistemas externos e falhas esperadas: conexão com PostgreSQL é necessária à aplicação; tratamento de indisponibilidade além do mecanismo padrão do Spring Boot não está especificado no material histórico.

## Critérios de aceitação

| ID | Dado / quando / então | Evidência verificável |
|---|---|---|
| AC-01 | Dado o backend configurado, ao iniciar a aplicação, então o endpoint de saúde deve responder com status `UP`. | `HealthControllerTest` verifica o mapa do controller; o README documenta a URL HTTP. Teste HTTP histórico não comprovado. |
| AC-02 | Dado o serviço PostgreSQL, ao iniciar o Compose, então o container deve passar no healthcheck e armazenar dados no volume nomeado. | Compose define `pg_isready`, healthcheck e volume. Execução não comprovada. |
| AC-03 | Dado o backend conectado ao banco, ao executar a inicialização com Flyway, então a migration V1 deve criar o schema `jarvis`. | `application.yml` aponta para migrations e V1 contém `CREATE SCHEMA`. Aplicação histórica da migration não comprovada. |
| AC-04 | Dado o script PowerShell e uma pasta `frontend` vazia, ao executá-lo, então deve gerar o projeto Angular configurado. | Script contém comando `ng new`; execução histórica não comprovada. |
| AC-05 | Dado o scaffold Angular, ao executar o teste fornecido, então a aplicação deve criar o componente raiz e renderizar o título scaffold. | `app.spec.ts` do snapshot inclui os testes; execução histórica não comprovada. |

## Cenários de teste

- Unitários: health controller retorna nome da aplicação, `UP` e timestamp; scaffold Angular cria o componente raiz e renderiza o título.
- Integração: não foi identificado teste de integração de banco/Compose pertencente à T-01.
- Interface/fluxo manual: executar o backend, abrir health endpoints e iniciar Angular; não há evidência histórica desses testes manuais.
- Segurança, concorrência e falhas: fora do escopo documentado da T-01.

## Dependências e restrições

- Dependências confirmadas: JDK 21, Maven, Node.js compatível com Angular 22, npm e Docker Compose, conforme README em `d45e680`.
- Restrições técnicas/operacionais: backend/frontend são iniciados separadamente; Compose contém somente PostgreSQL. A imagem `backend/Dockerfile` é runtime e não faz parte do Compose inicial.
- Compatibilidade de dados: V1 cria apenas o schema `jarvis`; tabelas de domínio eram explicitamente reservadas para etapas seguintes.

## Hipóteses e questões em aberto

| Item | Tipo (hipótese/pergunta) | Como confirmar | Estado |
|---|---|---|---|
| Os comandos `mvn clean verify`, `mvn spring-boot:run` e `npm start` foram executados durante T-01? | Pergunta | Encontrar log, CI ou registro contemporâneo da execução. | Não comprovado; apenas documentados no README. |
| O script `init-frontend.ps1` foi o mecanismo usado para gerar os arquivos Angular commitados? | Pergunta | Registro de execução ou evidência contemporânea. | Provável pelo README e pelo script, mas execução não comprovada. |
| O frontend tinha integração HTTP com o backend durante T-01? | Pergunta | Snapshot `d45e680` mostra rotas vazias e configuração sem HttpClient; nenhum fluxo de negócio identificado. | Não fazia parte do escopo documentado; integração não comprovada. |
| Existia um plano ou conjunto de tarefas original além da lista no README? | Pergunta | Localizar artefatos históricos fora do repositório/commits disponíveis. | Não comprovado; nenhum artefato SDD T-01 consta no snapshot. |

## Aprovação

- Escopo aprovado por: Não comprovado nesta reconstrução.
- Data: Não comprovada para aprovação histórica.
- Decisões/condições: reconstrução limitada às evidências no repositório e no commit `d45e680`.
- A próxima fase autorizada é somente: Não aplicável; nenhum avanço de implementação é autorizado por este documento.
