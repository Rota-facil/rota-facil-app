import { describe, expect, it } from "@jest/globals";
import { httpClient } from "@/http/httpClient/httpClient";
import { BusRequest } from "@/http/request/busRequest";

describe("BusRequest.getBus", () => {
  it("usa GET no endpoint de veículos e envia Bearer", async () => {
    const accessToken = "token-de-teste";
    const getRequest = jest.spyOn(httpClient, "get").mockResolvedValue({
      id: "vehicle-1",
    });

    await BusRequest.getBus(accessToken, "vehicle/1");

    expect(getRequest).toHaveBeenCalledWith("/vehicles/vehicle%2F1", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    getRequest.mockRestore();
  });

  it("propaga a falha ao consultar o veículo", async () => {
    const error = new Error("veículo não encontrado");
    const getRequest = jest.spyOn(httpClient, "get").mockRejectedValue(error);

    await expect(BusRequest.getBus("token-de-teste", "vehicle-1")).rejects.toBe(error);

    getRequest.mockRestore();
  });
});
