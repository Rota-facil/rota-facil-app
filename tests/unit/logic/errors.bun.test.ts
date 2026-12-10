import { describe, expect, it } from "bun:test";
import { getErrorMessage } from "@/errors/getErrorMessage";
import {
  notifySessionExpired,
  setSessionExpirationHandler,
} from "@/errors/sessionExpirationHandler";

describe("Normalização de erros", () => {
  it("prioriza a mensagem de uma instância de Error", () => {
    expect(getErrorMessage(new Error("Falha conhecida"), "Mensagem padrão")).toBe(
      "Falha conhecida",
    );
  });

  it("usa a mensagem padrão para valores que não são Error", () => {
    expect(getErrorMessage({ message: "Falha" }, "Mensagem padrão")).toBe("Mensagem padrão");
    expect(getErrorMessage(null, "Mensagem padrão")).toBe("Mensagem padrão");
  });
});

describe("Boundary de expiração da sessão", () => {
  it("notifica o handler registrado", async () => {
    let notifications = 0;
    const dispose = setSessionExpirationHandler(() => {
      notifications += 1;
    });

    await notifySessionExpired();
    dispose();

    expect(notifications).toBe(1);
  });

  it("aguarda handlers assíncronos", async () => {
    const events: string[] = [];
    const dispose = setSessionExpirationHandler(async () => {
      await Promise.resolve();
      events.push("sessão expirada");
    });

    await notifySessionExpired();
    dispose();

    expect(events).toEqual(["sessão expirada"]);
  });

  it("não permite que o descarte de um handler antigo remova o atual", async () => {
    const events: string[] = [];
    const disposeFirst = setSessionExpirationHandler(() => {
      events.push("antigo");
    });
    const disposeCurrent = setSessionExpirationHandler(() => {
      events.push("atual");
    });

    disposeFirst();
    await notifySessionExpired();
    disposeCurrent();

    expect(events).toEqual(["atual"]);
  });
});
