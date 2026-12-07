import { describe, expect, it } from "bun:test";
import { debug } from "@/debug/debug";

describe("Módulo de debug", () => {
  it("registra apenas metadados HTTP, sem token nem conteúdo sensível", () => {
    const originalLog = console.log;
    const calls: unknown[][] = [];

    console.log = (...args: unknown[]) => {
      calls.push(args);
    };

    try {
      debug.http.request(
        "POST",
        "/auth/login",
        "https://example.test/auth/login",
        { Authorization: "Bearer token-secreto" },
        JSON.stringify({ email: "user@example.com", password: "senha-secreta" }),
      );
    } finally {
      console.log = originalLog;
    }

    expect(JSON.stringify(calls)).not.toContain("token-secreto");
    expect(JSON.stringify(calls)).not.toContain("senha-secreta");
    expect(JSON.stringify(calls)).toContain("bodyLength");
    expect(JSON.stringify(calls)).toContain("hasAuthorization");
  });

  it("permite registrar um evento genérico", () => {
    const originalLog = console.log;
    const calls: unknown[][] = [];

    console.log = (...args: unknown[]) => {
      calls.push(args);
    };

    try {
      debug.log("custom.event", { value: "safe" });
    } finally {
      console.log = originalLog;
    }

    expect(JSON.stringify(calls)).toContain("custom.event");
  });
});
