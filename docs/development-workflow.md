# Fluxo de desenvolvimento SDD

O Jarvis usa um processo interno de Spec-Driven Development, sem exigir GitHub Spec Kit ou ferramentas adicionais. O objetivo é tornar escopo, decisões, tarefas e evidências revisáveis antes de declarar uma mudança concluída.

Use os templates em `specs/templates/` e siga `AGENTS.md` e `specs/constitution.md`. Os diretórios de funcionalidades são criados somente quando uma fase aprovada os autorizar.

## Fluxo e pontos de aprovação

```text
Specify → aprovação → Plan → aprovação → Tasks → aprovação → Implement → Validate → Close
```

O usuário controla cada transição. O agente pode analisar e preparar o próximo artefato após concluir a fase atual, mas deve parar e aguardar aprovação explícita antes de avançar. Aprovação de uma fase não autoriza automaticamente a implementação nem amplia o escopo.

## 1. Specify — definir o problema

1. Registre a solicitação, quem é afetado, o comportamento atual e o resultado desejado.
2. Inspecione o código, contratos, configurações, testes e documentação relacionados antes de propor solução.
3. Separe requisitos confirmados, hipóteses, perguntas e propostas.
4. Defina objetivos, fora de escopo, requisitos funcionais/não funcionais, segurança, privacidade, compatibilidade e critérios de aceitação verificáveis.
5. Identifique integrações, dados sensíveis, falhas, concorrência e cenários de teste relevantes.
6. Apresente a especificação para revisão e aguarde aprovação explícita para iniciar Plan.

Uma especificação histórica deve declarar sua proveniência retrospectiva e citar evidências; não deve ser apresentada como documento original.

## 2. Plan — analisar e projetar

1. Confirme a arquitetura existente e os padrões que precisam ser mantidos.
2. Descreva módulos, fluxos, arquivos, contratos e responsabilidades afetados.
3. Avalie alterações no banco, migrations, compatibilidade, integrações, autenticação, autorização e tratamento de erros.
4. Planeje testes, observabilidade, falhas, concorrência, implantação e reversão quando aplicável.
5. Compare alternativas quando houver decisão técnica relevante e proponha ADR se a arquitetura mudar.
6. Liste riscos, pressupostos e questões pendentes.
7. Apresente o plano e aguarde aprovação explícita para decompor Tasks.

## 3. Tasks — decompor o trabalho

1. Divida o plano em tarefas pequenas, ordenadas, verificáveis e independentes quando possível.
2. Para cada tarefa, informe dependências, arquivos/módulos, critério de conclusão, testes e evidência esperada.
3. Marque bloqueios e decisões que exigem retorno ao usuário.
4. Confirme que as tarefas permanecem dentro do escopo aprovado.
5. Apresente a lista e aguarde autorização explícita para implementar.

## 4. Implement — executar o escopo aprovado

1. Antes de editar, execute `git status --short`, examine o diff dos arquivos afetados e identifique alterações preexistentes.
2. Implemente somente tarefas aprovadas. Se a inspeção revelar mudança de escopo, risco ou requisito não previsto, pare a parte dependente e solicite decisão.
3. Preserve arquitetura, contratos, dados, segredos e finais de linha dos arquivos existentes.
4. Atualize testes e documentação requeridos pelas tarefas aprovadas.
5. Não faça commit automaticamente.

## 5. Validate — demonstrar os resultados

1. Execute os comandos previstos no plano e os critérios de aceitação aplicáveis.
2. Registre comando exato, diretório, resultado real, contagem de testes, testes ignorados e limitações ambientais.
3. Se o runner não iniciar, classifique a validação como não executada; não declare aprovação.
4. Revise segurança, `git status --short`, `git diff --stat` e `git diff --check`, respeitando finais de linha.
5. Faça testes manuais quando critérios de interface, navegador ou integração externa não puderem ser comprovados automaticamente.
6. Corrija falhas dentro do escopo autorizado; retorne ao usuário para aprovar alterações necessárias fora dele.

## 6. Close — relatório e encerramento

1. Apresente arquivos criados/modificados, decisões, comportamento entregue e alterações de dados.
2. Relate evidências reais de testes/build, falhas, limitações, riscos e pendências.
3. Atualize status e documentação sem transformar hipótese em fato.
4. Sugira uma mensagem Conventional Commit se for útil, sem executar commit.
5. Aguarde revisão/aprovação do usuário antes de começar outra fase ou funcionalidade.

## Iniciar uma funcionalidade

Depois de aprovada a estrutura documental, crie um diretório de funcionalidade sob `specs/features/` com `spec.md`, `plan.md`, `tasks.md` e `validation.md`. Identifique o trabalho e mantenha referências entre os artefatos. Não crie documentos retrospectivos nem assuma nomes/status históricos sem evidências.

## Decisões arquiteturais

Registre decisões relevantes em ADRs dentro de `docs/decisions/`, seguindo o padrão existente. Inclua status, contexto, decisão, alternativas consideradas e consequências. Uma ADR proposta não substitui aprovação do plano.

## Bugs e hotfixes

Use documentação proporcional ao risco e impacto. Um bug pequeno pode ter especificação e plano concisos no mesmo ciclo de revisão, mas deve registrar comportamento esperado, fora de escopo, critério reproduzível e validação. Mudanças de segurança, persistência, contrato, arquitetura ou concorrência exigem análise explícita. A urgência não autoriza automaticamente escopo maior; obtenha aprovação antes de editar.

## Manutenção documental

Atualize README, visão arquitetural, ADRs e artefatos da funcionalidade quando o comportamento confirmado mudar. Diferencie implementação, proposta, hipótese e histórico reconstruído. Não use prompts de solicitação como evidência de que o trabalho foi executado ou validado.
