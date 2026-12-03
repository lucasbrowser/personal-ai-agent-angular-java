# Constituição do Personal AI Agent — Jarvis

## Propósito

Esta constituição define princípios permanentes para decisões de produto e engenharia. Ela complementa as especificações e instruções operacionais; não substitui análise, critérios de aceitação, testes ou aprovação.

## Princípios obrigatórios

1. **Segurança e privacidade por padrão.** Dados, credenciais e integrações devem ser protegidos desde o desenho da solução.
2. **Isolamento por usuário.** Toda leitura ou escrita de dados pessoais deve ser autorizada e isolada no servidor com base na identidade autenticada.
3. **Responsabilidades claras.** Módulos e camadas devem ter limites compreensíveis e dependências controladas.
4. **Simplicidade antes de complexidade.** Adote a menor solução que atenda aos requisitos, sem infraestrutura ou abstrações especulativas.
5. **Código sustentável e testável.** Mudanças devem ser compreensíveis, verificáveis e compatíveis com os padrões efetivos do repositório.
6. **Compatibilidade com dados existentes.** Mudanças persistentes devem considerar dados e clientes já existentes.
7. **Migrations seguras.** Alterações de schema devem ser versionadas, compatíveis quando possível e nunca reescrever migrations já aplicadas.
8. **Observabilidade responsável.** Logs e diagnósticos devem ajudar a operar o sistema sem expor segredos ou conteúdo pessoal desnecessário.
9. **Documentação fiel.** Documentos devem descrever o comportamento confirmado e identificar claramente hipóteses, propostas e reconstruções retrospectivas.
10. **Evolução incremental aprovada.** O trabalho deve permanecer dentro do escopo e avançar de fase somente após aprovação explícita.
11. **Evidências antes da conclusão.** Testes, builds e critérios só podem ser declarados aprovados quando executados e observados.
12. **Mudanças arquiteturais explícitas.** Alterações nos limites de módulos, fluxos de segurança, persistência ou integrações devem ser justificadas e registradas.

## Decisões técnicas revisáveis

As tecnologias e escolhas abaixo descrevem o estado atual, mas podem mudar mediante especificação, análise de impacto, plano aprovado e documentação apropriada:

- Java/Spring Boot, Spring JDBC e organização modular atual.
- Angular, signals, RxJS e estrutura frontend atual.
- PostgreSQL, Flyway e convenções atuais de migrations.
- WebRTC direto do browser para OpenAI Realtime.
- Versões de linguagens, frameworks, bibliotecas, ferramentas e imagens de contêiner.
- Convenções internas de nomes, diretórios, DTOs e consultas.

Uma preferência técnica não deve ser promovida a princípio imutável apenas por estar implementada. Uma mudança deve preservar os princípios obrigatórios acima.

## Alteração desta constituição

Uma proposta de alteração deve identificar o princípio ou decisão afetada, motivação, alternativas, impacto em segurança/compatibilidade, documentos e código afetados e estratégia de validação. A mudança requer aprovação explícita do usuário antes da implementação. Alterações aprovadas devem ser revisadas juntamente com `AGENTS.md` e com as especificações impactadas, preservando o histórico da decisão.
