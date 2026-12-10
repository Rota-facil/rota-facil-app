# Etapa 0 — diagnóstico e preparação para testes

Data da baseline: 2026-12-09.

## Escopo verificado

O inventário percorreu `src/app`, `src/presentation`, `src/hooks`, `src/context`, `src/core`,
`src/http` e `tests`. A aplicação usa Expo SDK 54, React Native 0.81, Expo Router, TypeScript
strict, NativeWind, Bun para lógica e Jest/jest-expo para React Native.

As fronteiras observadas permanecem adequadas ao plano:

- rotas em `src/app` compõem telas;
- apresentação coordena hooks e callbacks, sem chamadas HTTP diretas;
- serviços em `src/core/service` usam requests, mappers e entidades;
- DTOs permanecem em `src/http/dto` e não são usados diretamente pela UI;
- MSW está disponível em `tests/mocks` para contratos HTTP;
- dependências nativas relevantes estão concentradas em MapLibre, Expo Linking,
  SecureStore/AsyncStorage, localização, câmera e seleção de arquivos.

## Pendência de apresentação

Os componentes relacionados ao upload revisados foram `UserDocumentCard`, `ProfileTemplate` e as
telas de perfil/documentos. Cada arquivo mantém um componente principal e props explícitas. O hook
`useUploadFilePicker` contém funções de infraestrutura de seleção e validação, mas não mistura
componentes visuais. Não foi identificada refatoração obrigatória nesta rodada.

## Baseline reproduzível

| Comando | Resultado |
| --- | --- |
| `bun run lint` | passou; Biome emitiu apenas informações sobre versão do schema e regra deprecated |
| `bun run typecheck` | passou |
| `bun run test-logic` | 83 testes aprovados em 23 arquivos |
| `bun run test-ui` | 42 testes aprovados em 12 suítes |
| `bun run test-full` | passou |

Cobertura Jest da baseline: 11,41% statements, 8,14% branches, 6,31% functions e 11,60% lines.
Essa métrica não é o atestado global do plano: ela ainda inclui arquivos sem testes e não consolida
a cobertura do runner Bun.

## Riscos priorizados

- P1: a meta de cobertura global exige uma estratégia versionada para combinar ou publicar
  separadamente Bun e Jest antes do gate de 90%.
- P2: o código nativo de MapLibre, permissões, localização e câmera exige validação em
  Development Build; a suíte local não cobre o mounting nativo.
- P2: há arquivos `.jest.ts` em `tests/unit/logic`; isso não quebra o runner atual, mas diverge da
  convenção documentada e deve ser normalizado somente quando houver uma mudança funcional ou uma
  tarefa de organização de testes.
- P2: a configuração do Biome está na versão de schema 2.4.16 enquanto o CLI instalado informa
  2.5.3; o lint passa, mas a configuração deve ser migrada em uma tarefa isolada.

## Decisão e próximo passo

Manter a arquitetura atual e avançar incrementalmente com testes por fronteira. A primeira mudança
adiciona caracterização dos caminhos faltantes do seletor de upload, sem introduzir dependências ou
refatorar componentes sem evidência.

O próximo incremento da Fase 1 deve priorizar lógica determinística ainda sem cobertura e registrar
uma solução para a métrica agregada antes de declarar qualquer percentual global.
