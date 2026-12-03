# SDD-01 — Implantação da estrutura documental do Spec-Driven Development

## Objetivo

Implementar no projeto Personal AI Agent — Jarvis o processo próprio de Spec-Driven Development (SDD), conforme diagnóstico aprovado na fase SDD-00.

A abordagem será interna, inspirada nas boas práticas do GitHub Spec Kit, sem instalar ferramentas, dependências ou extensões adicionais.

Nesta fase, criar as instruções permanentes dos agentes, a constituição do projeto, os templates e a documentação do fluxo SDD. Atualizar também os READMEs e a documentação arquitetural obsoleta.

A documentação retrospectiva detalhada das funcionalidades T-01 até T-04 será realizada exclusivamente na fase SDD-02.

## 1. Regras obrigatórias

- Antes de qualquer alteração, executar `git status --short` e registrar o estado inicial do workspace.
- Preservar integralmente alterações preexistentes.
- Não descartar, sobrescrever ou normalizar arquivos fora do escopo.
- Não modificar código de produção.
- Não alterar dependências, versões, configurações de build ou infraestrutura.
- Não executar migrations.
- Não instalar GitHub Spec Kit.
- Não criar funcionalidades ou roadmap fictícios.
- Não inventar evidências históricas.
- Não executar commits.
- Não avançar para SDD-02.
- Preservar os finais de linha existentes, especialmente CRLF no Windows.

Se identificar uma inconsistência que exija alteração de código ou configuração, documente-a no relatório, sem corrigi-la nesta fase.

## 2. Arquivos a criar

### Raiz

Criar:

`AGENTS.md`

### Estrutura SDD

Criar:

`specs/README.md`

`specs/constitution.md`

`specs/templates/spec-template.md`

`specs/templates/plan-template.md`

`specs/templates/tasks-template.md`

`specs/templates/validation-template.md`

Não criar ainda as especificações retrospectivas de T-01 a T-04.

## 3. Conteúdo do AGENTS.md

O arquivo deverá ser a principal referência operacional para Codex e outros agentes que trabalhem no repositório.

Deve conter:

### 3.1 Contexto do projeto
- Objetivo do Jarvis.
- Arquitetura efetivamente implementada.
- Monólito modular no backend.
- Frontend Angular.
- PostgreSQL e Flyway.
- Integração OpenAI Realtime com WebRTC.
- Organização dos módulos e diretórios.

Utilize as versões e tecnologias verificadas na auditoria SDD-00.

### 3.2 Regras de engenharia
- SOLID e DRY.
- Separação de responsabilidades.
- Baixo acoplamento.
- Código testável.
- Tratamento consistente de erros.
- Logging sem exposição de segredos.
- Nomenclatura e organização coerentes com o projeto existente.
- Evitar abstrações e dependências desnecessárias.

Não imponha padrões que contradigam a arquitetura já implementada.

### 3.3 Backend
Documentar as responsabilidades das camadas existentes:

- Controllers.
- Services.
- Repositories.
- DTOs.
- Domínios e módulos.
- Segurança e autenticação.
- Spring JDBC.
- Flyway.

Não introduzir JPA, Redis, mensageria ou outras tecnologias sem especificação e aprovação.

### 3.4 Frontend
Documentar:

- Organização Angular.
- Componentes e serviços.
- Gerenciamento de estado.
- Comunicação com backend.
- Tratamento de erros.
- Testes unitários.
- Build.

### 3.5 Segurança e privacidade
Estabelecer como regras obrigatórias:

- Identidade do usuário derivada do principal autenticado.
- Isolamento dos dados por usuário no servidor.
- Nunca confiar em `userId` enviado pelo frontend.
- Proteção dos access tokens, refresh cookies e credenciais.
- API key permanente da OpenAI exclusivamente no backend.
- Credenciais efêmeras utilizadas conforme o fluxo Realtime existente.
- Não registrar tokens, senhas ou credenciais nos logs.
- Validar entradas e respeitar autorização em todos os endpoints.
- Não expor dados de outro usuário.

### 3.6 Banco de dados
- PostgreSQL.
- Spring JDBC.
- Flyway.
- Migrations novas para alterações de schema.
- Não editar migrations já aplicadas.
- Preservar compatibilidade com dados existentes.
- Criar testes de integração quando apropriado.

### 3.7 Voz e WebRTC
Documentar as responsabilidades atuais do backend e do browser.

Preservar:
- Comunicação WebRTC direta entre browser e OpenAI.
- Credenciais permanentes protegidas no backend.
- Controle do ciclo de vida da sessão.
- Cancelamento de operações assíncronas.
- Liberação de microfone, tracks, peer connection e data channel.
- Isolamento entre sessões.
- Persistência das transcrições conforme o comportamento implementado.

Não modificar esse fluxo como consequência da documentação.

### 3.8 Testes e validação
Estabelecer que nenhuma etapa pode ser declarada concluída sem evidências reais.

Usar comandos compatíveis com os scripts existentes:

Backend:
- `mvn test`
- `mvn clean verify`, quando apropriado.

Frontend:
- `npm.cmd test -- --watch=false` no PowerShell Windows.
- `npm.cmd run build`.

Registrar:
- Comando executado.
- Diretório de execução.
- Resultado.
- Quantidade de testes, quando disponível.
- Testes ignorados e justificativas.
- Limitações ambientais.

Não declarar testes aprovados quando o runner não iniciou.

### 3.9 Git e preservação do workspace
- Inspecionar `git status` antes das alterações.
- Preservar alterações preexistentes.
- Não executar reset, checkout destrutivo ou limpeza indiscriminada.
- Não normalizar CRLF.
- Não executar commits automaticamente.
- Sugerir Conventional Commits ao concluir etapas.
- Não incluir arquivos locais ou segredos indevidos.

### 3.10 Processo SDD obrigatório
Estabelecer o fluxo:

Specify → Plan → Tasks → Implement → Validate → Close.

O agente deverá:

1. Analisar o problema e o estado atual do código.
2. Elaborar a especificação.
3. Aguardar aprovação explícita.
4. Elaborar o plano técnico.
5. Aguardar aprovação explícita.
6. Elaborar tarefas verificáveis.
7. Aguardar aprovação explícita para implementação.
8. Implementar somente o escopo aprovado.
9. Executar validações.
10. Apresentar relatório e aguardar aprovação para conclusão.

Não avançar automaticamente entre fases.

Para correções pequenas, permitir documentação simplificada e proporcional ao risco, sem dispensar critérios de aceitação e validação.

## 4. Constituição do projeto

Criar `specs/constitution.md`.

Incluir princípios permanentes:

1. Segurança e privacidade por padrão.
2. Isolamento dos dados por usuário.
3. Arquitetura modular e responsabilidades claras.
4. Simplicidade antes de complexidade.
5. Código sustentável e testável.
6. Evolução compatível com dados existentes.
7. Migrations seguras.
8. Observabilidade sem exposição de informações sensíveis.
9. Documentação alinhada ao comportamento real.
10. Evolução incremental com escopo aprovado.
11. Validação apoiada por evidências.
12. Controle explícito de mudanças arquiteturais.

Diferenciar:
- Princípios obrigatórios.
- Decisões técnicas revisáveis.

Spring JDBC, Angular, versões de ferramentas e organização interna são decisões técnicas revisáveis, não princípios imutáveis.

Definir também como uma alteração da constituição deverá ser proposta, justificada e aprovada.

## 5. Templates SDD

Todos os templates devem ser profissionais, objetivos e utilizáveis pelo Codex.

### 5.1 spec-template.md

Incluir:

- Identificação e status.
- Contexto e problema.
- Objetivos.
- Fora de escopo.
- Usuários e cenários.
- Estado atual do sistema.
- Requisitos funcionais identificados por IDs.
- Requisitos não funcionais identificados por IDs.
- Segurança e privacidade.
- Contratos e integrações.
- Critérios de aceitação verificáveis.
- Cenários de teste.
- Dependências.
- Hipóteses e questões em aberto.
- Aprovação.

Diferenciar requisitos confirmados, hipóteses e propostas.

### 5.2 plan-template.md

Incluir:

- Referência à especificação.
- Diagnóstico do código existente.
- Arquitetura proposta.
- Fluxos e componentes envolvidos.
- Backend e frontend.
- Banco de dados e migrations.
- Contratos de API.
- Integrações externas.
- Segurança.
- Compatibilidade.
- Estratégia de testes.
- Riscos.
- Alternativas consideradas.
- Decisões técnicas.
- Aprovação.

### 5.3 tasks-template.md

Incluir:

- Identificador de tarefa.
- Descrição.
- Dependências.
- Arquivos ou módulos envolvidos.
- Critério verificável de conclusão.
- Testes exigidos.
- Estado da tarefa.
- Evidências.

As tarefas devem ser pequenas, ordenadas e independentes sempre que possível.

### 5.4 validation-template.md

Incluir:

- Ambiente de validação.
- Requisitos e critérios de aceitação.
- Matriz requisito/evidência.
- Comandos executados.
- Resultados reais.
- Testes aprovados.
- Testes falhos.
- Testes não executados e justificativa.
- Build backend/frontend.
- Testes manuais.
- Segurança.
- Revisão de Git/diff.
- Riscos remanescentes.
- Conclusão e aprovação.

## 6. Documentação do fluxo

Criar `docs/development-workflow.md`.

Explicar detalhadamente:

- Como iniciar uma nova funcionalidade.
- Como criar sua especificação.
- Como realizar a análise técnica.
- Como preparar o plano.
- Como decompor tarefas.
- Como solicitar aprovação.
- Como implementar.
- Como validar.
- Como encerrar.
- Como registrar decisões arquiteturais.
- Como tratar bugs e hotfixes com fluxo proporcional.
- Como manter os documentos atualizados.

O processo deverá permitir que o usuário controle cada transição.

## 7. Atualizar o README raiz

Atualizar `README.md` com base no estado atual confirmado na auditoria SDD-00.

Organizar:

1. Apresentação do Jarvis.
2. Objetivos e funcionalidades implementadas.
3. Estado atual do projeto.
4. Arquitetura.
5. Tecnologias e versões confirmadas.
6. Estrutura do repositório.
7. Pré-requisitos.
8. Configuração de ambiente.
9. Variáveis de ambiente necessárias, sem valores secretos.
10. Inicialização do PostgreSQL.
11. Inicialização do backend.
12. Inicialização do frontend.
13. Testes.
14. Build.
15. Documentação.
16. Processo SDD.
17. Como contribuir e propor funcionalidades.

Corrigir as informações obsoletas identificadas na auditoria:

- Remover afirmações de que autenticação, voz, histórico ou memória ainda serão implementados quando já estiverem disponíveis.
- Documentar T-04 conforme o comportamento efetivamente existente.
- Não afirmar que há extração automática de memórias se isso não estiver implementado.
- Diferenciar funcionalidades implementadas de propostas futuras.

Usar comandos reais verificados nos scripts e configurações.

## 8. Atualizar docs/architecture/overview.md

Corrigir as informações obsoletas identificadas na auditoria.

O documento deverá refletir:
- Arquitetura atual.
- Módulos existentes.
- Fluxos de autenticação.
- Fluxo de voz.
- Conversas e mensagens.
- Memória de longo prazo.
- Persistência e banco de dados.
- Limites de responsabilidade entre backend e frontend.

Não inventar funcionalidades nem transformar propostas futuras em funcionalidades existentes.

Preservar e respeitar ADRs existentes.

## 9. Atualizar frontend/README.md

Substituir o boilerplate do Angular CLI por uma documentação breve do frontend Jarvis.

Incluir:
- Responsabilidade do frontend.
- Estrutura principal.
- Comunicação com backend.
- Autenticação.
- Voz e WebRTC.
- Comandos de desenvolvimento, testes e build.
- Referência ao README raiz e à documentação SDD.

Não inventar scripts.

## 10. Limites desta fase

Não criar:

- `specs/features/T-01-foundation/`
- `specs/features/T-02-authentication/`
- `specs/features/T-03-realtime-voice/`
- `specs/features/T-04-conversation-memory/`

Essas pastas e seus documentos serão criados na fase SDD-02, com documentação retrospectiva fundamentada.

Não criar roadmap de funcionalidades futuras sem aprovação.

## 11. Validação documental

Depois das alterações:

1. Verificar todos os links relativos entre documentos.
2. Verificar consistência de nomes e caminhos.
3. Verificar se os comandos documentados existem nos scripts e configurações.
4. Verificar se as versões documentadas correspondem aos arquivos versionados.
5. Verificar se não há segredos ou valores de `.env`.
6. Verificar se README e overview não se contradizem.
7. Executar `git diff --check` preservando os finais de linha.
8. Não executar testes de aplicação sem necessidade, pois esta etapa é documental.
9. Verificar `git status --short` e `git diff --stat` ao final.

## 12. Relatório final obrigatório

Apresentar:

### A. Arquivos criados
Lista e finalidade.

### B. Arquivos atualizados
Lista e resumo das mudanças.

### C. Conteúdo do AGENTS.md
Resumo das regras operacionais implementadas.

### D. Processo SDD
Explicar como o fluxo funciona e como o usuário aprova cada fase.

### E. README
Informar quais inconsistências foram corrigidas.

### F. Verificações
Informar links, comandos, versões, segredos e diff check.

### G. Preservação do workspace
Comparar o estado inicial e final, destacando alterações preexistentes preservadas.

### H. Pendências
Listar somente itens que realmente ficaram pendentes.

### I. Commit sugerido
Propor uma mensagem Conventional Commits, sem executar commit.

## 13. Encerramento

Esta fase termina após a implantação dos documentos especificados.

Não iniciar SDD-02.

Não criar as especificações retrospectivas T-01 a T-04.

Aguardar revisão e aprovação explícita do usuário antes de qualquer próxima fase.