# Frontend Jarvis

Aplicação Angular standalone responsável pela interface de autenticação, histórico de conversas e interação por voz. Para pré-requisitos, configuração do backend e inicialização completa, consulte o [README raiz](../README.md).

## Estrutura principal

- `src/app/auth/`: login, guard, interceptor e serviço de autenticação.
- `src/app/conversations/`: lista, seleção e apresentação do histórico.
- `src/app/voice/`: chamadas de conversa/sessão, eventos Realtime e ciclo de vida WebRTC.
- `src/app/home.component.ts`: composição da Home autenticada.
- `proxy.conf.json`: encaminha `/api` ao backend local durante `ng serve`.

O access token fica em memória. O frontend envia-o em chamadas protegidas; o backend continua responsável pela autorização e isolamento dos dados. O refresh token não é lido pelo JavaScript: é um cookie HttpOnly.

## Voz e WebRTC

O browser solicita permissão do microfone e conecta diretamente à OpenAI Realtime usando uma credencial efêmera obtida do backend. A chave permanente OpenAI não deve ser incluída no bundle Angular. O frontend controla a limpeza das tracks, PeerConnection, DataChannel e estado local da sessão. Áudio e SDP não são enviados à API Jarvis nesse fluxo.

## Comandos

Execute no PowerShell Windows, neste diretório:

```powershell
npm ci
npm start
npm.cmd test -- --watch=false
npm.cmd run build
```

`npm start` executa `ng serve`; o builder de teste Angular usa Vitest. Não há script E2E declarado no `package.json`.

## Documentação

- [README raiz e execução completa](../README.md)
- [Arquitetura](../docs/architecture/overview.md)
- [Fluxo SDD](../docs/development-workflow.md)
- [Índice e templates SDD](../specs/README.md)
