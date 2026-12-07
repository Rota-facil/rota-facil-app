# Pendências

## Endpoint de notificações

- Data: 2026-12-07
- Status: temporariamente desativado no aplicativo.
- Endpoint: `GET /notifications/my?page=0&size=3`
- Evidência: o login retorna `200`, `GET /users/me` retorna `200` e `GET /trips/my-today` retorna `200` usando o mesmo token. A chamada de notificações retorna `401`.
- O endpoint não está presente no OpenAPI publicado em `/v3/api-docs`.
- Decisão: a chamada foi desativada em `src/http/request/notificationRequest.ts` e retorna uma página vazia localmente para não invalidar a sessão do usuário.
- Para reativar: confirmar no backend o caminho, método, contrato de resposta e regra de autorização; depois restaurar a chamada HTTP e adicionar testes de contrato.
