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
- `authenticated-primary-navigation.yaml`: login com conta de teste e navegação Home → Perfil →
  Notificações → Home, sem validar os conteúdos dessas telas.

Os quatro primeiros fluxos não autenticam usuários nem dependem de API. O fluxo autenticado exige
backend disponível e uma conta de teste. Os cenários de cadastro persistido, viagens, mapa, QR Code
e permissões ainda não fazem parte desta etapa.

## Fluxo autenticado

O perfil `e2e-test` usa o ambiente EAS `production` porque é onde o projeto mantém atualmente as
variáveis públicas necessárias para inicializar a API. O ideal é migrar esse perfil para um ambiente
E2E dedicado assim que ele existir, evitando que a suíte dependa de dados produtivos.

O fluxo autenticado exige as variáveis `MAESTRO_E2E_EMAIL` e `MAESTRO_E2E_PASSWORD`. Elas devem
ser cadastradas como secrets do ambiente de CI/EAS e apontar para uma conta de estudante dedicada
ao teste, com dados não produtivos e elegibilidade documental suficiente para acessar a área
privada. Nunca coloque os valores no YAML, no `.env` versionado ou no bundle.

O fluxo usa apenas os rótulos acessíveis da barra de navegação (`Inicio`, `Perfil` e `Avisos`) e
aguarda a transição entre telas. Não há asserções sobre nome, viagens, notificações ou qualquer
outro dado retornado pela API.

## Limitações atuais

- Ainda não há Development Build executada nesta sessão;
- a execução local depende do binário Maestro e de um dispositivo/emulador;
- os fluxos de backend autenticado dependem da conta de teste e das secrets configuradas no CI;
- relatórios, screenshots e vídeos não devem conter tokens, payloads privados ou dados do ambiente.

## Expo Workflows

O CI da Fase 3 está em `.eas/workflows/e2e-tests.yml`. A primeira versão usa apenas Android,
o perfil `e2e-test`, gera um APK e executa os fluxos `.maestro/flows/*.yaml` usando o `build_id`.
A execução é acionada pela label `run-e2e` em um Pull Request. iOS poderá ser adicionado depois,
sem alterar os fluxos Android.
