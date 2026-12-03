# Fase SDD-00 — Auditoria do projeto para adoção de Spec-Driven Development

## Objetivo

Preparar o projeto Personal AI Agent — Jarvis para adotar um processo próprio de Spec-Driven Development (SDD).

A abordagem escolhida é um SDD interno, inspirado nas boas práticas do GitHub Spec Kit, mas sem instalar o Spec Kit, adicionar dependências ou introduzir ferramentas externas obrigatórias.

Nesta primeira fase, faça exclusivamente uma auditoria READ-ONLY do repositório e apresente uma proposta fundamentada para:

1. Criar o arquivo AGENTS.md na raiz.
2. Atualizar o README.md.
3. Criar a estrutura de documentação SDD em specs/.
4. Definir a constituição do projeto.
5. Criar templates de especificação, planejamento, tarefas e validação.
6. Organizar o histórico das funcionalidades T-01 até T-04 sem inventar informações.

## 1. Regras obrigatórias

- NÃO modifique nenhum arquivo nesta fase.
- NÃO crie diretórios ou documentos ainda.
- NÃO altere código de produção.
- NÃO altere configurações ou dependências.
- NÃO execute migrations.
- NÃO faça commit.
- Preserve integralmente todas as alterações preexistentes.
- Não normalize CRLF.
- Não presuma que a documentação atual está correta sem verificar o conteúdo.
- Não invente funcionalidades, endpoints, configurações, comandos ou tecnologias.
- Diferencie funcionalidades implementadas, planejadas e propostas.

Esta fase é exclusivamente de diagnóstico e planejamento documental.

## 2. Auditar a estrutura atual

Inspecione:

- Estrutura de diretórios.
- README.md atual.
- Documentação existente em docs/.
- Documentação de arquitetura e decisões técnicas.
- Backend Java e Spring Boot.
- Frontend Angular.
- Configurações do PostgreSQL e Flyway.
- Docker Compose e infraestrutura.
- Integração OpenAI Realtime e WebRTC.
- Autenticação e segurança.
- Conversas e memória de longo prazo.
- Testes automatizados.
- Arquivos de configuração e variáveis de ambiente.
- Diretório prompts/.
- AGENTS.md ou arquivos equivalentes existentes, inclusive instruções locais em subdiretórios.

Identifique também as versões efetivamente declaradas nos arquivos de configuração, sem assumir que as versões anteriormente utilizadas continuam sendo as atuais.

## 3. Proposta de AGENTS.md

Proponha o conteúdo de um AGENTS.md que estabeleça instruções permanentes para o Codex e demais agentes.

Deve contemplar:

### Identidade e contexto
- Objetivo do Jarvis.
- Arquitetura efetivamente implementada.
- Tecnologias e versões confirmadas.
- Organização dos módulos.

### Regras de engenharia
- Princípios SOLID, DRY e separação de responsabilidades.
- Padrões de nomenclatura.
- Tratamento de erros.
- Logging.
- Testabilidade.
- Organização das camadas.
- Reutilização e manutenção de código.

### Segurança
- Autenticação e autorização.
- Isolamento dos dados por usuário.
- Proteção de tokens, cookies e credenciais.
- Segredos exclusivamente em configurações protegidas.
- Validação de entradas.
- Segurança das integrações externas.
- Não confiar em dados de identidade enviados pelo frontend.

### Banco de dados
- PostgreSQL.
- Flyway.
- Estratégia de migrations.
- Compatibilidade com dados existentes.
- Regras para alterações de schema.

### Frontend
- Angular.
- Organização de componentes e serviços.
- Gerenciamento de estado.
- Tratamento de erros.
- Testes e acessibilidade, quando aplicável.

### Voz e OpenAI Realtime
- Arquitetura WebRTC existente.
- Responsabilidades do backend e browser.
- Proteção de credenciais.
- Ciclo de vida das sessões.
- Cancelamento e limpeza de recursos.
- Persistência de transcrições e contexto, conforme implementação existente.

### Testes e validação
- Testes unitários.
- Testes de integração.
- Testcontainers, quando aplicável.
- Build backend e frontend.
- Verificações de segurança.
- Evidências obrigatórias para declarar uma etapa concluída.

### Git
- Preservar alterações preexistentes.
- Não descartar arquivos sem autorização.
- Não executar commits automaticamente.
- Sugerir mensagens Conventional Commits.
- Não incluir segredos ou arquivos locais indevidos.

### SDD obrigatório
- Especificação antes do planejamento.
- Planejamento antes das tarefas.
- Aprovação do usuário antes da implementação.
- Validação antes da conclusão.
- Não avançar automaticamente entre fases.

## 4. Proposta da constituição do projeto

Proponha `specs/constitution.md`.

Esse documento deverá conter princípios permanentes e não negociáveis do Jarvis.

Inclua, no mínimo:

- Segurança por padrão.
- Privacidade e isolamento por usuário.
- Arquitetura modular.
- Simplicidade antes de complexidade.
- Código testável e sustentável.
- Compatibilidade e migrações seguras.
- Observabilidade.
- Documentação atualizada.
- Evolução incremental.
- Evidências antes de declarar conclusão.

Diferencie princípios arquiteturais obrigatórios de preferências técnicas que podem mudar mediante decisão documentada.

## 5. Proposta de estrutura SDD

Avalie a estrutura:

specs/
├── README.md
├── constitution.md
├── templates/
│   ├── spec-template.md
│   ├── plan-template.md
│   ├── tasks-template.md
│   └── validation-template.md
└── features/
    ├── T-01-foundation/
    ├── T-02-authentication/
    ├── T-03-realtime-voice/
    └── T-04-conversation-memory/

Proponha ajustes se forem necessários.

Cada funcionalidade deverá ter:

- spec.md
- plan.md
- tasks.md
- validation.md

Explique como tratar funcionalidades históricas já concluídas e funcionalidades novas ainda não implementadas.

## 6. Processo de desenvolvimento proposto

Defina o fluxo:

### Fase 1 — Specify
Documentar problema, objetivos, escopo, requisitos funcionais e não funcionais, critérios de aceitação, segurança e cenários de teste.

### Fase 2 — Plan
Analisar o código existente, propor arquitetura, arquivos afetados, banco de dados, integrações, riscos e decisões técnicas.

### Fase 3 — Tasks
Decompor o plano em tarefas pequenas, ordenadas e verificáveis.

### Fase 4 — Implement
Implementar somente as tarefas aprovadas, preservando arquitetura e compatibilidade.

### Fase 5 — Validate
Executar testes, builds, verificações de segurança e critérios de aceitação.

### Fase 6 — Close
Atualizar documentação, apresentar evidências, registrar pendências e sugerir Conventional Commit.

Explique os critérios para avançar de uma fase para outra e a necessidade de aprovação explícita do usuário.

## 7. Atualização do README.md

Analise o README atual e apresente uma proposta de atualização.

O README deverá ser útil para um desenvolvedor que acaba de clonar o Jarvis.

Considere:

- Apresentação do projeto.
- Objetivos e funcionalidades implementadas.
- Arquitetura e tecnologias.
- Estrutura de diretórios.
- Pré-requisitos e versões confirmadas.
- Configuração de ambiente.
- Variáveis de ambiente, sem valores secretos.
- Inicialização da infraestrutura.
- Inicialização do backend.
- Inicialização do frontend.
- Execução de testes.
- Build.
- Documentação de arquitetura.
- Processo SDD.
- Como propor e desenvolver uma nova funcionalidade.

Não invente comandos. Confira os scripts, arquivos Compose e configurações reais antes de documentá-los.

## 8. Histórico das etapas T-01 até T-04

Identifique as evidências existentes para documentar:

- T-01 — Fundação.
- T-02 — Autenticação e segurança.
- T-03 — OpenAI Realtime e WebRTC.
- T-04 — Conversas e memória.

Não reescreva o histórico como se os documentos fossem especificações originais.

A documentação retroativa deverá deixar explícito que é uma reconstrução baseada no estado atual do código, documentação e evidências disponíveis.

Não invente critérios de aceitação históricos que não possam ser comprovados.

## 9. Relatório obrigatório

Apresente:

1. Diagnóstico da estrutura atual.
2. Arquivos documentais existentes e sua finalidade.
3. Tecnologias e versões efetivamente confirmadas.
4. Lacunas e inconsistências documentais.
5. Estrutura SDD recomendada.
6. Proposta detalhada de AGENTS.md.
7. Proposta de constitution.md.
8. Templates recomendados.
9. Proposta de atualização do README.
10. Estratégia de documentação retroativa T-01 a T-04.
11. Riscos e cuidados para implantação do SDD.
12. Lista exata dos arquivos que deverão ser criados ou atualizados na próxima fase.

Não implemente nada nesta execução.

## 10. Encerramento

Ao final, aguarde minha aprovação do diagnóstico e da estrutura proposta.

Não inicie a criação dos documentos sem autorização explícita.

Não avance para outra atividade do Jarvis.