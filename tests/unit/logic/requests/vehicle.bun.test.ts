import { describe, expect, it } from "bun:test";
import { BusRequest } from "@/http/request/busRequest";
import { stubHttpClientMethod } from "./http-client-double";

describe("Consulta de veículo do motorista", () => {
  it("consulta o veículo pelo identificador do motorista no contrato do monólito", async () => {
    const accessToken = "token-de-teste";
    const getRequest = stubHttpClientMethod("get", () => Promise.resolve({ id: "vehicle-1" }));

    try {
      await BusRequest.getBusByDriver(accessToken, "driver/1");

      expect(getRequest.calls).toContainEqual([
        "/vehicles/drivers/driver%2F1",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      getRequest.restore();
    }
  });

  it("usa GET no endpoint de veículos e envia Bearer", async () => {
    const accessToken = "token-de-teste";
    const getRequest = stubHttpClientMethod("get", () =>
      Promise.resolve({
        id: "vehicle-1",
      }),
    );

    try {
      await BusRequest.getBus(accessToken, "vehicle/1");

      expect(getRequest.calls).toContainEqual([
        "/vehicles/vehicle%2F1",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      ]);
    } finally {
      getRequest.restore();
    }
  });

  it("propaga a falha ao consultar o veículo", async () => {
    const error = new Error("veículo não encontrado");
    const getRequest = stubHttpClientMethod("get", () => Promise.reject(error));

    try {
      await expect(BusRequest.getBus("token-de-teste", "vehicle-1")).rejects.toBe(error);
    } finally {
      getRequest.restore();
    }
  });
});
