# MR — Expansão da cobertura de testes até 90%

## Resumo

Este MR amplia a estratégia de testes do Rota Fácil por contexto de código e eleva a cobertura
unionizada entre Jest e Bun para **90,03%**.

O trabalho cobre telas, hooks, serviços, regras de domínio, rotas Expo e integrações críticas sem
adicionar dependências pagas ou incluir relatórios no índice do Git.

## Problema

Havia caminhos relevantes sem testes, principalmente em:

- jornadas de estudante e motorista;
- autenticação, onboarding e guardas de rota;
- scanner e adaptador de QR Code;
- sincronização e persistência de localização;
- mapa, polling, zoom e fallback geográfico;
- upload, armazenamento e validações de domínio;
- componentes compartilhados de navegação, notificações e confirmação destrutiva.

Também era necessário medir Jest e Bun de forma agregada, sem somar percentuais duplicados.

## Solução implementada

### Testes de interface e orquestração

- estados de loading, erro, retry e redirecionamento da Home do motorista;
- ações de viagem do estudante: entrada, seleção de locais, check-in, cancelamento e avaliação;
- ações do motorista: início, cancelamento com justificativa, QR Code e avaliação de aluno;
- login, cadastro, onboarding e guardas de sessão/elegibilidade;
- scanner QR em estados de permissão, processamento, sucesso e falha;
- adaptador de rota do scanner com parâmetros escalares e em array;
- barras de navegação, notificações, seleção de prefeitura e confirmação destrutiva;
- contextos de viagem das Homes e tela legada de Home do estudante.

### Testes de lógica e serviços

- regras de progresso da rota, retorno, pontos e níveis de zoom;
- modelo do mapa, coordenadas inválidas, fallback e seleção de viagem;
- sincronização de localização, fila, retry, descarte e falhas permanentes;
- persistência em SecureStore/AsyncStorage, limpeza e normalização de erros;
- validação de uploads e inferência de MIME;
- parsing, contexto e incompatibilidade de QR Code.

## Evidências de validação

| Validação | Resultado |
| --- | --- |
| Jest completo com cobertura | 74 suítes, 299 testes aprovados |
| Bun completo com cobertura | 141 testes aprovados |
| Cobertura unionizada Jest + Bun | 4.543/5.046 linhas — **90,03%** |
| TypeScript strict | Aprovado |
| Biome/Lefthook no commit | Executado; commit aprovado |
| Mensagem de commit | Conventional Commit validado |

Comandos principais executados:

```bash
bun run test-ui -- --coverage
bun test --coverage --coverage-reporter=lcov --coverage-dir=/tmp/rota-facil-bun-coverage
bun run typecheck
```

## Arquitetura de testes

- Jest permanece responsável por telas, hooks, contextos, Expo Router e React Native.
- Bun permanece responsável por lógica pura, mappers, regras de domínio e serviços isoláveis.
- Os testes exercitam interfaces públicas e callbacks observáveis.
- Dependências visuais e nativas são isoladas somente nas fronteiras necessárias.
- Não foram adicionados `istanbul ignore`, exclusões artificiais ou dependências pagas.

## Riscos e limitações conhecidas

- O mapa nativo continua dependente de APIs nativas e não é totalmente exercitado pelo runner
  Jest sem um ambiente de Development Build.
- A execução E2E Maestro depende de dispositivo/emulador, Development Build, API acessível e
  credenciais de teste dedicadas.
- A cobertura de linhas atingiu 90,03%; isso não substitui análise de branches, mutação, E2E real
  e validação manual de responsividade.
- Permanecem avisos de chaves React em alguns mocks de testes existentes; eles não falham o gate,
  mas devem ser tratados em uma limpeza posterior.

## Checklist

- [x] Testes relacionados aos respectivos contextos de código.
- [x] Casos de sucesso, loading, erro e recuperação nos fluxos críticos.
- [x] Cobertura Jest e Bun medida de forma unionizada.
- [x] Typecheck executado.
- [x] Commit validado por Biome e commitlint.
- [x] Relatórios mantidos fora do commit.
- [ ] Execução E2E em Development Build/CI com dispositivo disponível.
- [ ] Mutation testing com score mínimo definido e aprovado.

## Commit final do agrupamento

`8600162 test(coverage): reach ninety percent union coverage`

> Este arquivo é um documento local de apoio ao MR e não deve ser incluído no commit de código.
