import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type { BusEntity } from "@/core/entity/BusEntity";
import { BusService } from "@/core/service/busService";
import { useBus } from "@/hooks/useBus";

jest.mock("@/core/service/busService", () => ({ BusService: { getBus: jest.fn() } }));
jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedBusService = jest.mocked(BusService);

describe("useBus", () => {
  beforeEach(() => jest.clearAllMocks());

  it("carrega o ônibus e limpa o estado", async () => {
    const bus = { id: "bus-1" } as BusEntity;
    mockedBusService.getBus.mockResolvedValue(bus);
    const { result } = await renderHook(() => useBus());

    await act(async () => {
      await result.current.loadBus(bus.id);
    });
    expect(result.current.bus).toBe(bus);
    expect(result.current.error).toBeNull();

    await act(async () => result.current.clearBus());
    expect(result.current.bus).toBeNull();
  });

  it("retorna nulo e registra erro quando a consulta falha", async () => {
    mockedBusService.getBus.mockRejectedValue(new Error("Ônibus indisponível"));
    const { result } = await renderHook(() => useBus());

    let response: BusEntity | null = null;
    await act(async () => {
      response = await result.current.loadBus("bus-1");
    });

    expect(response).toBeNull();
    expect(result.current.error).toBe("Ônibus indisponível");
    expect(result.current.isLoading).toBe(false);
  });
});
