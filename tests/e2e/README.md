# Testes E2E

## Decisão da Fase 3

A ferramenta escolhida para o primeiro smoke test é o Maestro. A escolha é local e reversível:

- o Maestro opera pela camada de acessibilidade e trata o aplicativo como uma caixa preta;
- os fluxos são YAML e não exigem dependência npm nem instrumentação JavaScript;
- a mesma estratégia pode ser usada em Android e iOS;
- o projeto já utiliza `expo-dev-client`, `scheme` `rotafacil` e um perfil EAS de Development Build;
- a ferramenta permite validar o binário final, permissões e deep links sem acoplar o teste a detalhes do React Native.

O Detox permanece uma alternativa caso a equipe precise de sincronização fina com o runtime JS,
asserções programáticas ou integração nativa mais profunda. Neste momento, o custo adicional de
instrumentação e configuração nativa não compensa para o smoke test inicial.

## Pré-requisitos

1. Maestro instalado na máquina ou disponível no runner de CI.
2. Development Build instalada com package id Android `com.rotafacil.app`.
3. Emulador Android ou dispositivo autorizado; iOS exige macOS e simulador.
4. Ambiente de teste determinístico, sem backend de produção e sem contas reais.
5. Metro ou bundle de teste disponível conforme `docs/RUNNING.md`.

## Execução

```bash
bun run e2e:smoke
```

O comando executa `.maestro/flows/smoke.yaml`. A configuração não altera `newArchEnabled` nem
instala o Maestro no bundle JavaScript.

## Smoke inicial

O smoke limpa o estado do aplicativo, confirma a abertura do onboarding, pula para o login e
confirma a tela de autenticação. Ele não tenta autenticar contra backend real.

## Fluxos determinísticos atuais

- `smoke.yaml`: abertura, estado inicial e acesso ao login;
- `onboarding-navigation.yaml`: avanço por todos os slides e entrada no login;
- `auth-validation.yaml`: validação de campos vazios, e-mail inválido e senha curta;
- `auth-registration-navigation.yaml`: navegação login → cadastro → login.

Esses fluxos não autenticam usuários nem dependem de API. Os cenários de login válido, cadastro
persistido, viagens, mapa, QR Code e permissões exigirão ambiente de backend e dados de teste.

## Limitações atuais

- Ainda não há Development Build executada nesta sessão;
- a execução local depende do binário Maestro e de um dispositivo/emulador;
- os fluxos de login real, deep link Google, mapa, QR Code e permissões serão adicionados somente
  após o smoke de abertura passar;
- relatórios, screenshots e vídeos não devem conter tokens, payloads privados ou dados do ambiente.

## Expo Workflows

O CI da Fase 3 está em `.eas/workflows/e2e-tests.yml`. A primeira versão usa apenas Android,
o perfil `e2e-test`, gera um APK e executa os fluxos `.maestro/flows/*.yaml` usando o `build_id`.
A execução é acionada pela label `run-e2e` em um Pull Request. iOS poderá ser adicionado depois,
sem alterar os fluxos Android.
