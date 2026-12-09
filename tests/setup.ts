import { MswServer } from "./mocks/server";

process.env.EXPO_PUBLIC_API_BASE_URL ??= "https://api.example.com";

beforeAll(() => {
  MswServer.listen({ onUnhandledRequest: "error" });
});

afterEach(() => {
  MswServer.resetHandlers();
});

afterAll(() => {
  MswServer.close();
});
