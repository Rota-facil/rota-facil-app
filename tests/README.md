# Organização dos testes

Os testes são agrupados primeiro pelo nível de validação e depois pelo contexto:

```text
tests/
├── unit/
│   ├── logic/
│   └── presentation/
├── integration/
│   └── presentation/
└── e2e/
```

Use `unit/logic` para funções, mappers, validadores, requests e services isolados. Use
`unit/presentation` para hooks, componentes e serviços que dependem de Expo ou React Native.
Use `integration` para fluxos que combinam camadas, como apresentação com MSW. Os cenários E2E
devem ser adicionados em `e2e` sem misturar seus artefatos aos testes unitários ou de integração.
