# Plano de testes da aplicação Rota Fácil

## Objetivo

Construir a estratégia de qualidade da aplicação começando por uma etapa de saneamento e seguindo quatro fases independentes e cumulativas:

0. diagnóstico arquitetural e refatoração preparatória;
1. testes unitários;
2. testes de integração;
3. testes end to end;
4. testes de mutação.

Cada etapa e fase terá implementação, validação, commit atômico, descrição de MR no padrão de `.github/PULL_REQUEST_TEMPLATE.md` e relatório próprio. O relatório de cada etapa só será produzido depois que o modelo correspondente for disponibilizado em `/temp`; antes disso, será solicitado ao responsável.

O objetivo final é atingir e comprovar pelo menos 90% de cobertura do código elegível, com a métrica definida de forma reprodutível e separada por linhas, branches, funções e statements. Cobertura não substitui qualidade dos cenários: testes redundantes ou mutantes sobreviventes deverão ser tratados antes da conclusão.

## Estado atual e restrições

- Projeto React Native/Expo SDK 54 com Expo Router, TypeScript, NativeWind e Development Build.
- Lógica sem dependência de React Native: Bun, em arquivos `*.bun.test.ts`.
- Hooks, contextos, telas e componentes: Jest com `jest-expo`, em arquivos `*.jest.ts`/`*.jest.tsx`.
- MSW já existe em `tests/mocks` e deve ser usado para contratos HTTP de integração.
- `tests/integration/` e `tests/e2e/` possuem documentação inicial, mas não há ainda uma suíte E2E configurada.
- Não há ferramenta de mutação configurada no `package.json`.
- `temp/pendencias.md` registra a necessidade de manter componentes de apresentação em arquivos individuais, com um componente por arquivo, especialmente nos componentes criados durante o upload.
- A cobertura atual do Jest não representa sozinha toda a lógica coberta pelo Bun; a métrica final deverá consolidar ou declarar explicitamente os escopos de cada runner.
- Tokens, senhas, credenciais OAuth e dados privados não podem aparecer em fixtures, snapshots, logs ou relatórios.
- A configuração `newArchEnabled` deve permanecer ativa.

## Critério global de cobertura

Durante a etapa 0 será criado um inventário de código elegível, excluindo apenas arquivos gerados, configuração, tipos sem execução, entradas de framework e adaptadores que não possam ser instrumentados de maneira confiável. Cada exclusão deverá ser registrada e revisada.

O critério de conclusão será:

- cobertura agregada mínima de 90% em statements e linhas;
- cobertura mínima de 90% em functions e branches, salvo exceção aprovada e documentada;
- relatório reproduzível por comando versionado;
- todos os testes unitários, integração e E2E críticos passando;
- resultado de mutação acompanhado de score, mutantes sobreviventes e justificativa para cada exclusão;
- nenhum teste flaky conhecido sem plano de correção.

O número de cobertura será acompanhado ao fim de cada fase, mas o atestado de 90% só poderá ser emitido após a fase de mutação e a execução final completa.

## Regras comuns para as quatro fases

### Qualidade dos testes

- Nomear testes pelo comportamento esperado, em português quando seguir o padrão existente.
- Cobrir sucesso, erro, vazio, limites, cancelamento e concorrência quando aplicável.
- Preferir fakes determinísticos; usar mocks somente para verificar uma fronteira externa.
- Não depender de rede, relógio real, ordem incidental ou serviços de produção.
- Não testar detalhes privados ou classes CSS quando o comportamento observável for suficiente.
- Isolar estado, SecureStore, AsyncStorage, Linking, WebBrowser, localização e MapLibre.
- Reutilizar handlers MSW e fixtures seguras, sem tokens reais.

### Validação mínima por etapa

```bash
bun run lint
bun run typecheck
bun run test-full
```

Cada fase acrescentará os comandos específicos da ferramenta adotada. O resultado, duração, quantidade de testes, cobertura e limitações devem constar no relatório da fase.

### Commit e MR

Cada fase deve produzir pelo menos um commit atômico, sem incluir `.env`, builds, logs, imagens, documentos temporários ou alterações não relacionadas. O padrão será:

```text
test(unit): cover application core behavior
test(integration): cover HTTP and session contracts
test(e2e): cover critical user journeys
test(mutation): configure mutation quality gate
```

Refatorações necessárias devem ter commits próprios, separados dos testes:

```text
refactor(presentation): split upload components by responsibility
refactor(testability): isolate external dependencies
```

O MR de cada fase deve seguir `.github/PULL_REQUEST_TEMPLATE.md` e conter:

- escopo e motivação;
- comandos executados e resultado;
- cobertura antes/depois;
- evidências relevantes;
- riscos e limitações;
- checklist preenchido;
- referência da issue.

Antes de cada commit, revisar `git diff`, `git status`, arquivos staged e confirmar que nenhum `.md` de `/temp` foi adicionado por engano.

## Etapa 0 — diagnóstico arquitetural e refatoração preparatória

### Objetivo

Garantir que o código tenha limites, responsabilidades e pontos de observação suficientes para receber testes confiáveis. Testes não devem cristalizar acoplamentos, componentes monolíticos ou contratos ambíguos.

Esta etapa não é uma licença para reescrever a aplicação. Toda refatoração deverá ser orientada por evidência, preservar o comportamento e ser acompanhada por teste de caracterização quando o comportamento existente ainda não estiver documentado.

### 0A — inventário e diagnóstico

- mapear módulos de `src/app`, `src/presentation`, `src/hooks`, `src/context`, `src/core` e `src/http`;
- identificar fronteiras entre apresentação, orquestração, domínio, requests e infraestrutura;
- registrar componentes que misturam HTTP, navegação, persistência ou regra de negócio;
- identificar estado assíncrono com loading, erro, cancelamento e navegação acoplados;
- identificar dependências nativas difíceis de testar: MapLibre, Linking, WebBrowser, SecureStore, localização, câmera e QR Code;
- levantar duplicação de fixtures, mocks, handlers e regras de validação;
- inventariar cobertura e código sem testes antes de qualquer movimentação;
- revisar todas as pendências registradas em `temp/pendencias.md`.

### 0B — refatoração obrigatória registrada em `pendencias.md`

- revisar os componentes em `src/presentation/` criados durante a implementação do upload;
- garantir um componente principal por arquivo, com responsabilidades e props explícitas;
- extrair componentes auxiliares somente quando isso melhorar coesão, reutilização ou testabilidade;
- preservar a API visual e os estados observáveis;
- adicionar ou ajustar testes de caracterização antes de separar componentes com comportamento existente;
- atualizar a pendência somente quando a verificação estiver concluída.

### 0C — refatorações condicionais

Executar somente se o diagnóstico encontrar um ganho concreto:

- separar regra de negócio de componente visual;
- extrair adaptadores para serviços nativos e rede;
- reduzir hooks com responsabilidades múltiplas;
- normalizar contratos e mappers que dificultem fixtures determinísticas;
- centralizar estados compartilhados apenas quando houver duplicação real;
- remover código morto, mocks de produção e caminhos demo que atrapalhem a cobertura;
- corrigir nomes, tipos e limites de módulo que impeçam testar comportamento sem detalhes de implementação.

Não fazer refatoração cosmética, migração ampla de estilo ou troca de biblioteca sem necessidade demonstrada.

### Saída da etapa

- inventário arquitetural e lista de riscos;
- decisão explícita sobre cada item de `temp/pendencias.md`;
- refatorações necessárias em commits próprios;
- testes de caracterização para comportamentos preservados;
- baseline de cobertura e tempo de execução;
- MR seguindo o template;
- solicitar o modelo de relatório em `/temp` antes de gerar o relatório da etapa 0.

### Gate

Lint, typecheck e suíte existente passam antes e depois das refatorações. Não pode haver mudança funcional não planejada. Cada refatoração deve ter motivação, escopo, rollback e evidência de que melhora testabilidade, coesão, segurança ou manutenção.

## Fase 1 — testes unitários

### Objetivo

Cobrir a maior parte da lógica determinística com testes rápidos, sem React Native, rede ou dispositivos.

### Escopo prioritário

- entidades, mappers e DTOs;
- validadores e schemas;
- serviços de autenticação, sessão, documentos, viagens, notificações e localização;
- construção e validação de URLs e query params;
- modelo do mapa, GeoJSON e regras de rota OSRM;
- tratamento e normalização de erros;
- utilitários de arquivos, CPF e tokens;
- transições de estado isoláveis em hooks, quando o teste de UI não for necessário.

### Organização

- manter `tests/unit/logic/*.bun.test.ts` para lógica pura e requests isoláveis;
- manter `tests/unit/presentation/*.jest.ts(x)` para hooks, contextos e componentes;
- complementar testes de autenticação com login normal, restauração de sessão, chamada protegida, OAuth autenticado e conclusão de cadastro;
- cobrir rotas de mapa sem geometria, geometria inválida, erro do OSRM e ausência de configuração;
- eliminar duplicação de fixtures e criar builders apenas quando houver repetição real.

### Saída da fase

- suíte unitária ampliada e determinística;
- baseline de cobertura por runner e agregado disponível;
- commit `test(unit): ...`;
- MR seguindo o template;
- solicitar o modelo de relatório em `/temp` antes de gerar o relatório final da fase.

### Gate

Lint, typecheck, testes Bun, testes Jest e cobertura unitária devem passar. A etapa 0 deve estar concluída antes de iniciar a ampliação unitária. Falhas de cobertura devem virar lista priorizada para as fases seguintes, não ser escondidas por exclusões.

## Fase 2 — testes de integração

### Objetivo

Validar contratos entre camadas reais do aplicativo e suas fronteiras externas sem depender do backend de produção.

### Testes funcionais de caixa preta

Além dos testes de contrato e integração técnica, esta fase passa a conter uma suíte funcional de caixa preta. Esses testes devem observar o comportamento pelo contrato público do aplicativo — serviço, request, resposta HTTP, estado persistido e resultado funcional — sem importar funções privadas, substituir o `httpClient` por doubles ou validar detalhes de implementação.

Os casos de teste devem preservar os identificadores funcionais fornecidos no catálogo `CT-001` a `CT-036`. Quando o cenário exigir renderização, navegação real, permissões nativas ou um broker, ele permanece catalogado nesta estratégia, mas é executado na fase que possui o ambiente necessário:

| Grupo | Casos | Execução na Fase 2 | Fase complementar |
| --- | --- | --- | --- |
| Cadastro, perfil e prefeitura do usuário | CT-001 a CT-005, CT-014 | Fluxo serviço/request/handler, persistência isolada e regras observáveis | Fase 3 para navegação visual |
| Viagens do aluno | CT-006 a CT-009, CT-013 | Contratos de listagem, detalhe, inscrição, cancelamento, pontos e filtros por prefeitura | Fase 3 para jornada em tela |
| Check-in e QR Code | CT-010 a CT-012 | Serviço de check-in, idempotência, validação de payload e erros funcionais | Fase 3 para câmera e permissão real |
| Viagens do motorista | CT-015 a CT-021, CT-029 | Requests, transições funcionais, alunos, paradas, início, finalização, cancelamento e QR | Fase 3 para fluxo navegável |
| Administração da prefeitura | CT-022 a CT-026 | CRUDs, autorização, filtros e relatório contra handlers controlados | Fase 3 para telas responsivas |
| Serviços pós-evento | CT-027 e CT-028 | Apenas quando o contrato do app estiver disponível; validar payload e resposta | Fase 4/ambiente backend para processamento real |
| Autorização e autenticação | CT-030 e CT-031 | Sessão, acesso protegido, perfis e respostas 401/403 | Fase 3 para redirecionamento visual |
| Auditoria e mensageria | CT-032 a CT-034 | Não pertencem ao contrato atual do app; devem ser registrados como dependência externa | Backend/infraestrutura |
| Responsividade e infraestrutura | CT-035 e CT-036 | Fora do escopo do runner de integração | Fase 3 e validação operacional |

Cada caso executável na Fase 2 deve ter, no mínimo, um cenário positivo e os erros de contrato relevantes. O resultado deve registrar `Resultado esperado`, `Resultado atual`, evidência do handler utilizado e o status `Aprovado`, `Falhou` ou `Bloqueado por dependência externa`. Um caso não deve ser marcado como aprovado apenas porque o request foi enviado: devem ser verificadas requisição, headers, query, corpo, resposta transformada, persistência e efeito funcional observável.

O catálogo funcional deve permanecer separado dos testes automatizados quando contiver passos de usuário. A automação pode referenciar o ID do caso no nome do teste e na documentação, mas não deve transformar uma limitação de ambiente em um falso positivo.

### Escopo prioritário

- `httpClient` com autenticação, serialização, multipart, timeout e extração de erros;
- requests de autenticação, viagens, notificações, documentos e perfil;
- MSW com respostas de sucesso, paginação, 401, 403, 404, 409, 422, 5xx, payload inválido e falha de rede;
- serviços que combinam request, mapper e entidade;
- persistência e restauração de sessão com SecureStore/AsyncStorage isolados;
- integração do fluxo Google até o callback, sem usar contas reais;
- integração do modelo do mapa com dados de viagem e geometria OSRM simulada;
- hooks que coordenam loading, sucesso, erro, cancelamento e navegação quando o contrato puder ser observado.

### Regras

- handlers MSW devem representar contratos publicados e fixtures mínimas;
- não usar URLs reais ou tokens reais;
- resetar handlers e estado entre testes;
- verificar requisição, headers, query, corpo e transformação da resposta;
- relacionar cada teste funcional automatizado ao ID `CT-*` correspondente;
- manter dados, pré-condições, passos e resultado atual reproduzíveis em fixtures e handlers mínimos;
- classificar explicitamente casos não executáveis no app como dependência de E2E, backend, RabbitMQ ou infraestrutura;
- não confundir teste de integração com teste E2E: não abrir aplicativo nem depender de dispositivo.

### Saída da fase

- suíte de contratos e fronteiras integrada ao `test-full`;
- suíte funcional de caixa preta com os casos da Fase 2 automatizáveis e matriz de rastreabilidade para os demais;
- commit `test(integration): ...`;
- MR seguindo o template;
- solicitar o modelo de relatório em `/temp` antes de gerar o relatório final da fase.

### Gate

Todos os testes unitários e de integração passam; handlers não dependem de produção; cobertura agregada é atualizada; falhas de contrato têm evidência reproduzível.

## Fase 3 — testes end to end

### Objetivo

Configurar a ferramenta E2E e validar jornadas críticas observáveis em uma Development Build, cobrindo navegação, persistência, integração nativa e estados que não podem ser garantidos apenas por testes unitários ou de integração.

### Configuração da ferramenta

Antes de escrever os cenários:

- comparar Detox, Maestro ou outra alternativa compatível com Expo SDK 54, React Native 0.81, New Architecture, Android/iOS, CI e Development Build;
- escolher a ferramenta e registrar a decisão no MR, incluindo limitações conhecidas;
- instalar somente a dependência necessária e atualizar o lockfile;
- criar a configuração versionada da ferramenta, scripts no `package.json` e diretórios de fixtures/artefatos;
- definir o comando local e o comando de CI, com seleção explícita de plataforma e ambiente;
- configurar o build de teste ou a Development Build exigida, sem alterar `newArchEnabled`;
- configurar isolamento de ambiente, backend stub/ambiente de teste, dados determinísticos e limpeza entre cenários;
- configurar coleta de screenshots, vídeos e logs somente quando úteis, removendo tokens e dados sensíveis dos artefatos;
- validar primeiro um smoke test de abertura do app antes de adicionar jornadas completas.

### Jornadas prioritárias

- inicialização, onboarding e restauração de sessão;
- login normal, erro de credencial e navegação para área privada;
- cadastro e tratamento de erro;
- login Google autenticado e conclusão de cadastro Google via deep link;
- estudante visualizando viagens e mapa com rota OSRM;
- motorista iniciando viagem, enviando localização e encerrando o fluxo;
- notificações de estudante e motorista, incluindo loading, vazio e erro;
- permissões e check-in por QR Code, quando a infraestrutura de teste permitir simulação segura;
- logout e bloqueio de rota privada após limpeza da sessão.

### Escolha da ferramenta

Antes de instalar qualquer dependência, avaliar compatibilidade com Expo SDK 54, React Native 0.81, New Architecture, Android/iOS, CI e Development Build. Comparar Detox, Maestro ou outra alternativa disponível no ambiente. A decisão deverá registrar:

- suporte ao runtime e ao fluxo de build;
- estabilidade de sincronização;
- execução local e CI;
- controle de deep links, permissões e rede;
- custo de manutenção e diagnóstico de falhas.

Não usar E2E contra backend de produção. Preferir ambiente de teste, fixtures controladas ou um backend stub dedicado.

### Saída da fase

- ferramenta escolhida e configuração mínima versionada;
- dependência, lockfile, scripts, configuração de execução e documentação operacional da ferramenta;
- smoke suite pequena e confiável para jornadas críticas;
- artefatos de falha sem dados sensíveis;
- commit `test(e2e): ...`;
- MR seguindo o template;
- solicitar o modelo de relatório em `/temp` antes de gerar o relatório final da fase.

### Gate

O gate de configuração exige que a Development Build seja gerada e aberta pelo comando documentado, que o smoke test execute localmente e que o ambiente de teste seja reproduzível. O gate de cobertura exige que a smoke suite e as jornadas críticas passem em pelo menos uma plataforma inicialmente. Limitações de iOS, CI, permissões ou MapLibre devem ser documentadas antes de ampliar a cobertura.

## Fase 4 — testes de mutação

### Objetivo

Configurar a ferramenta de mutação e medir se os testes detectam alterações semânticas relevantes, priorizando regras de negócio, contratos HTTP, autenticação, navegação crítica e lógica do mapa.

### Preparação

- avaliar StrykerJS ou alternativa compatível com TypeScript/Jest/Bun, considerando o runner que será instrumentado;
- escolher a ferramenta e registrar a decisão no MR, incluindo compatibilidade, limitações e escopo inicial;
- instalar a dependência somente após o spike de compatibilidade e atualizar o lockfile;
- criar configuração versionada com arquivos-alvo, mutadores habilitados, testes utilizados, timeouts, paralelismo e diretórios de relatório;
- adicionar scripts explícitos para execução rápida, execução completa e geração do relatório;
- configurar thresholds de score somente depois de obter um baseline real, evitando bloquear a primeira execução sem evidência;
- integrar o comando ao CI de forma controlada, com escopo reduzido para validações rápidas e execução completa agendada ou obrigatória antes do MR final;
- garantir que os relatórios não contenham tokens, payloads privados ou dados do ambiente;
- executar primeiro em escopo reduzido para medir tempo e ruído;
- excluir código gerado, tipos, configuração, adaptadores nativos e trechos que não possam ser mutados com valor;
- manter exclusões versionadas e justificadas;
- separar mutantes mortos, sobreviventes, timeout e não cobertos;
- nunca considerar apenas o score global sem revisar sobreviventes críticos.

### Escopo prioritário

- regras do `tripMapModel` e conversão GeoJSON;
- `RoutingService` e fallback de OSRM;
- requests e mappers;
- autenticação, normalização de callback e controle de loading/navegação;
- notificações e paginação;
- validadores e regras de documentos/check-in.

### Saída da fase

- configuração de mutação reproduzível, scripts locais e integração de CI definidos;
- baseline inicial de score, tempo de execução e quantidade de mutantes;
- relatório de score e catálogo de mutantes sobreviventes;
- novos testes ou correções de testes para sobreviventes relevantes;
- commit `test(mutation): ...`;
- MR seguindo o template;
- solicitar o modelo de relatório em `/temp` antes de gerar o relatório final da fase.

### Gate final

- a ferramenta de mutação executa no escopo documentado sem depender de produção;
- configuração, scripts, lockfile e thresholds estão versionados e reproduzíveis;
- cobertura agregada mínima de 90% conforme o critério global;
- score de mutação acordado para o escopo elegível, com justificativa para exceções;
- unit, integração e E2E críticos verdes;
- lint e typecheck verdes;
- relatório final produzido no modelo fornecido;
- atestado de 90% baseado em saída de ferramenta, não em estimativa.

## Refatoração contínua entre as fases

As fases de refatoração não terminam necessariamente na etapa 0. Depois de cada fase, será feita uma revisão curta do código e dos testes para identificar problemas introduzidos ou revelados pela nova evidência.

Uma refatoração intermediária será aberta somente quando houver pelo menos uma destas condições:

- teste difícil de entender por causa de acoplamento da produção;
- duplicação que gere fixtures divergentes ou comportamento inconsistente;
- flaky test causado por responsabilidade ou ciclo de vida mal isolado;
- cobertura baixa concentrada em um módulo que exige ajuste de fronteira;
- mutante sobrevivente que revele regra difícil de observar;
- violação de `temp/pendencias.md` ou da direção de dependências do projeto.

Cada refatoração intermediária terá:

1. diagnóstico e evidência;
2. teste de caracterização ou contrato, quando necessário;
3. alteração mínima e reversível;
4. validação completa;
5. commit `refactor(...)` separado;
6. atualização do MR/relatório da fase correspondente.

## Ordem de execução e dependências

```text
Etapa 0: inventário + refatoração ──┐
        ↓
Fase 1: unitários ────────┤
        ↓                 │
Refatoração se necessária ┤
        ↓                 │
Fase 2: integração ──────┤── cobertura agregada incremental
        ↓                 │
Refatoração se necessária ┤
        ↓                 │
Fase 3: E2E ──────────────┘
        ↓
Refatoração se necessária
        ↓
Fase 4: mutação
        ↓
Relatório final + atestado de 90%
```

Cada etapa e fase pode ser revisada e revertida isoladamente. A próxima fase começa somente após o gate da anterior, os commits de teste/refatoração e o MR correspondente. Relatórios não devem ser gerados com um modelo improvisado: quando a etapa ou fase estiver pronta para o relatório, solicitar o arquivo-modelo que será colocado em `/temp`.

## Riscos e respostas

| Risco | Resposta |
| --- | --- |
| Cobertura do Bun não aparece no relatório Jest | Definir mecanismo de consolidação ou publicar métricas separadas com escopo explícito antes do atestado final. |
| Meta de 90% incentiva testes artificiais | Priorizar contratos e mutação; revisar exclusões e sobreviventes. |
| E2E instável por animação, rede ou dispositivo | Usar ambiente controlado, dados determinísticos, waits sem tempo fixo quando possível e smoke suite pequena. |
| MapLibre e permissões exigem runtime nativo | Executar em Development Build e documentar plataforma validada. |
| Ferramenta de mutação incompatível com Bun/Expo | Avaliar adaptador/runner compatível e restringir inicialmente o escopo a Jest/TypeScript instrumentável. |
| Fixtures expõem credenciais ou tokens | Usar valores sintéticos, mascarar relatórios e revisar logs antes do commit. |
| Mudanças de código misturadas aos testes | Manter commits por fase e rejeitar alterações não relacionadas no staging. |
| Refatoração altera comportamento sem cobertura suficiente | Criar teste de caracterização antes da mudança, executar baseline e manter rollback simples. |
| Componentes de apresentação continuam monolíticos | Tratar `temp/pendencias.md` como gate da etapa 0 e revisar novamente antes dos testes E2E. |

## Decisão

Adotar a sequência diagnóstico/refatoração → unitários → integração → E2E → mutação, com refatorações intermediárias condicionadas por evidência, gates explícitos e commits atômicos. A maior parte da cobertura virá de testes unitários e de integração; E2E ficará restrito às jornadas críticas; mutação será usada para validar a força dos testes e não como substituto de cobertura.

O plano não instala dependências nem altera scripts nesta etapa. As refatorações e decisões de ferramentas serão tomadas nas etapas correspondentes, após verificar compatibilidade com as versões reais do projeto.
