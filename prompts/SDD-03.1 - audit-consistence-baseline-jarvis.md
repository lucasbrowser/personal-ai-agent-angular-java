# SDD-03.1 — Auditoria de consistência e baseline documental do Jarvis

Atue como arquiteto de software sênior, engenheiro de qualidade e especialista em Spec-Driven Development (SDD).

## 1. Objetivo

Realizar uma auditoria abrangente da documentação SDD do projeto Jarvis após a conclusão das documentações retrospectivas T-01, T-02, T-03 e T-04.

O objetivo é avaliar se a documentação atual:

- É coerente internamente.
- Representa adequadamente a arquitetura implementada.
- Mantém rastreabilidade entre requisitos, implementação e validação.
- Distingue decisões arquiteturais de detalhes de implementação.
- Registra limitações e riscos conhecidos.
- Está preparada para orientar novas funcionalidades.
- Oferece um processo SDD suficientemente claro e repetível.

Esta etapa é exclusivamente READ-ONLY.

Não altere nenhum arquivo.

## 2. Leitura obrigatória

Leia integralmente:

### Governança

- `AGENTS.md`
- `specs/README.md`
- `specs/constitution.md`
- `docs/development-workflow.md`

### Templates

- `specs/templates/spec-template.md`
- `specs/templates/plan-template.md`
- `specs/templates/tasks-template.md`
- `specs/templates/validation-template.md`

### Documentação retrospectiva

Leia os 16 documentos:

- `specs/features/T-01-foundation/spec.md`
- `specs/features/T-01-foundation/plan.md`
- `specs/features/T-01-foundation/tasks.md`
- `specs/features/T-01-foundation/validation.md`

- `specs/features/T-02-authentication/spec.md`
- `specs/features/T-02-authentication/plan.md`
- `specs/features/T-02-authentication/tasks.md`
- `specs/features/T-02-authentication/validation.md`

- `specs/features/T-03-realtime-voice/spec.md`
- `specs/features/T-03-realtime-voice/plan.md`
- `specs/features/T-03-realtime-voice/tasks.md`
- `specs/features/T-03-realtime-voice/validation.md`

- `specs/features/T-04-conversation-memory/spec.md`
- `specs/features/T-04-conversation-memory/plan.md`
- `specs/features/T-04-conversation-memory/tasks.md`
- `specs/features/T-04-conversation-memory/validation.md`

### Arquitetura e decisões

- `README.md`
- `docs/architecture/overview.md`
- Todos os ADRs existentes em `docs/decisions/`
- Documentação de segurança existente, caso haja.

## 3. Auditoria de consistência documental

Avalie:

### 3.1 Estrutura e completude

- Todas as funcionalidades possuem os quatro documentos?
- Os documentos seguem os templates?
- As seções obrigatórias estão preenchidas?
- Existem documentos vazios ou excessivamente genéricos?
- Os critérios de aceitação são verificáveis?
- Os requisitos possuem identificadores estáveis, quando necessário?
- As tarefas podem ser relacionadas aos requisitos?

### 3.2 Consistência entre documentos

Procure:

- Requisitos duplicados.
- Requisitos contraditórios.
- Diferenças de terminologia.
- Divergências de responsabilidades.
- Descrições conflitantes da arquitetura.
- Inconsistências entre spec e plan.
- Tarefas sem requisitos correspondentes.
- Critérios de aceitação sem validação associada.
- Validações sem requisito ou tarefa correspondente.

Não considere uma diferença temporal uma contradição automaticamente. Verifique se a documentação distingue corretamente implementação inicial, evolução posterior e estado atual.

### 3.3 Consistência histórica

Verifique se:

- T-01 representa apenas a fundação.
- T-02 distingue implementação inicial e hardening.
- T-03 distingue voz original e integração posterior com conversas.
- T-04 separa suas evoluções e subdivisões.
- Os commits citados existem no histórico disponível.
- Não há funcionalidades posteriores atribuídas incorretamente a etapas anteriores.
- Resultados históricos de execução não são presumidos.

### 3.4 Rastreabilidade

Avalie se existe rastreabilidade suficiente entre:

- Requisitos e componentes.
- Requisitos e tarefas.
- Tarefas e commits.
- Critérios de aceitação e testes.
- Decisões arquiteturais e ADRs.
- Riscos e mecanismos de mitigação.

Identifique referências inexistentes, caminhos incorretos e nomes de testes que não correspondam ao código atual.

## 4. Auditoria de consistência arquitetural

Compare a documentação com o estado atual do código e configurações, sem modificá-los.

Investigue:

### Backend

- Java e Spring Boot.
- Arquitetura modular.
- Responsabilidades dos módulos.
- Spring JDBC e ausência ou presença de JPA.
- PostgreSQL e Flyway.
- Configuração de segurança.
- Tratamento de erros.
- APIs e contratos.
- Persistência e transações.

### Frontend

- Angular.
- Organização dos módulos e serviços.
- Autenticação.
- Histórico e conversas.
- Serviços de voz.
- Gerenciamento de estado.
- Ciclo de vida WebRTC.
- Estratégia de testes.

### Infraestrutura

- Docker Compose.
- PostgreSQL.
- Variáveis de ambiente.
- Configuração de execução.
- Dependências externas.

### Integrações

- OpenAI Realtime API.
- Credenciais efêmeras.
- WebRTC.
- Comunicação entre browser e backend.
- Persistência de mensagens.
- Recuperação de contexto.

Para cada divergência, apresente:

1. Documento que afirma algo.
2. Evidência encontrada no código ou configuração.
3. Descrição da divergência.
4. Impacto.
5. Recomendação.

Não leia arquivos `.env` e não exponha segredos.

## 5. Auditoria dos ADRs

Analise todos os ADRs existentes.

Verifique:

- Se as decisões continuam válidas.
- Se existem decisões documentadas que não correspondem ao código.
- Se decisões importantes estão sem ADR.
- Se há decisões duplicadas.
- Se os ADRs possuem status adequado.
- Se as especificações apontam para os ADRs relevantes.

Não crie, edite ou altere ADRs nesta etapa.

## 6. Consolidação de lacunas técnicas

Reúna os problemas e limitações já identificados nas documentações T-01 a T-04.

Considere, entre outros, os seguintes pontos, verificando-os novamente antes de classificá-los:

- Integridade entre `CONVERSATION_EXTRACTED` e `source_conversation_id`.
- Atualização de `last_used_at`.
- Atualização do painel de histórico após eventos de voz.
- Confiança nas transcrições enviadas pelo browser.
- Política CORS para `PUT` e `DELETE`.
- Compatibilidade de cookies `SameSite` com topologias cross-site.
- Testes de integração real com OpenAI e navegador.
- Cobertura de concorrência e ciclo de vida WebRTC.
- Ausência de extração automática de memórias.

Para cada item, classifique:

- Confirmado.
- Parcialmente confirmado.
- Não confirmado.
- Resolvido.
- Não aplicável.

Também indique:

- Severidade: crítica, alta, média ou baixa.
- Impacto funcional ou de segurança.
- Dependências.
- Recomendação.
- Necessidade ou não de uma futura spec de implementação.

Não transforme automaticamente todas as lacunas em tarefas de desenvolvimento.

## 7. Avaliação da governança SDD

Avalie se o processo atual permite iniciar uma nova funcionalidade sem ambiguidades.

Verifique se estão claros:

- Como nasce uma nova feature.
- Como são aprovados requisitos.
- Como o plano técnico é aprovado.
- Como tarefas são criadas.
- Como mudanças de escopo são tratadas.
- Como bugs e hotfixes são documentados.
- Como os testes são definidos.
- Como a validação é registrada.
- Como ocorre o encerramento.
- Como alterações de arquitetura são registradas.
- Como novas funcionalidades se relacionam com funcionalidades existentes.

Identifique melhorias necessárias nos documentos globais, mas não as implemente.

## 8. Proposta de baseline documental

Com base na auditoria, apresente uma proposta de baseline.

Avalie se é necessário criar futuramente:

- Índice geral de funcionalidades.
- Matriz de rastreabilidade.
- Registro consolidado de riscos e lacunas.
- Catálogo de APIs.
- Catálogo de decisões arquiteturais.
- Convenção de identificadores de requisitos.
- Convenção de versionamento das specs.
- Documento de status das funcionalidades.

Não crie esses documentos nesta etapa.

Recomende apenas aqueles que agreguem valor real, evitando burocracia documental.

## 9. Classificação dos achados

Utilize as seguintes categorias:

- CRÍTICO: compromete segurança, integridade ou funcionamento essencial.
- ALTO: divergência arquitetural ou documental importante.
- MÉDIO: lacuna relevante de rastreabilidade ou manutenção.
- BAIXO: melhoria de clareza, padronização ou organização.

Diferencie claramente:

- Problema real no código.
- Problema de documentação.
- Risco de implantação.
- Melhoria futura.
- Informação não comprovada.

Não classifique ausência de evidência histórica como defeito de implementação.

## 10. Restrições obrigatórias

- Não alterar código Java.
- Não alterar código Angular.
- Não alterar migrations.
- Não alterar configurações.
- Não alterar documentação.
- Não alterar templates.
- Não alterar ADRs.
- Não criar arquivos.
- Não excluir arquivos.
- Não renomear arquivos.
- Não executar testes.
- Não executar builds.
- Não instalar dependências.
- Não realizar refatorações.
- Não executar commit.
- Não ler `.env`.
- Não expor segredos.
- Preservar integralmente o workspace.

A atividade deve ser 100% READ-ONLY.

## 11. Relatório final obrigatório

Apresente o diagnóstico nesta estrutura:

### A. Resumo executivo

- Estado geral da documentação.
- Nível de consistência.
- Principais riscos.
- Prontidão para novas funcionalidades.

### B. Auditoria das 16 especificações

Tabela com:

- Funcionalidade.
- Documento.
- Completude.
- Consistência.
- Rastreabilidade.
- Problemas encontrados.

### C. Divergências arquiteturais

Tabela com:

- Identificador.
- Severidade.
- Documento.
- Evidência.
- Impacto.
- Recomendação.

### D. Auditoria de ADRs

Apresente decisões válidas, decisões que precisam de revisão e decisões ausentes.

### E. Registro consolidado de lacunas

Tabela com:

- ID.
- Descrição.
- Classificação.
- Severidade.
- Impacto.
- Recomendação.

### F. Governança SDD

Avalie o processo atual e apresente melhorias necessárias.

### G. Proposta de baseline

Liste os documentos que realmente deveriam ser consolidados na próxima etapa.

### H. Plano recomendado de correção

Organize em ordem de prioridade, separando:

1. Correções documentais.
2. Decisões arquiteturais.
3. Investigações técnicas.
4. Futuras implementações.

### I. Integridade do workspace

Confirme:

- Nenhum arquivo foi modificado.
- Nenhum arquivo foi criado ou excluído.
- Nenhum teste ou build foi executado.
- Alterações preexistentes foram preservadas.

## 12. Encerramento

Não implemente nenhuma recomendação.

Apresente o diagnóstico completo e aguarde aprovação explícita antes de iniciar SDD-03.2.