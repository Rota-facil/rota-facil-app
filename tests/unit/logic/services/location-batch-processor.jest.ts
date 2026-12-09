import { describe, expect, it, jest } from "@jest/globals";
import type { LocationObject } from "expo-location";
import { LocationBatchProcessor } from "@/core/service/locationBatchProcessor";
import type { LocationBatchSink } from "@/core/service/locationBatchSink";
import { handleError } from "@/errors/handleError";

jest.mock("@/core/service/locationBatchSink", () => ({
  locationSyncBatchSink: { deliver: jest.fn() },
}));

jest.mock("@/errors/handleError", () => ({
  handleError: jest.fn(),
}));

const mockedHandleError = jest.mocked(handleError);

function locationWith(latitude: number, longitude: number, timestamp: number): LocationObject {
  return {
    coords: {
      accuracy: 5,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      latitude,
      longitude,
      speed: null,
    },
    timestamp,
  };
}

function createSink(deliver: LocationBatchSink["deliver"] = jest.fn(async () => {})) {
  return { deliver };
}

describe("Processamento de lotes de localização", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("ignora lote ausente ou vazio", async () => {
    const sink = createSink();

    await expect(LocationBatchProcessor.process(null, { sink })).resolves.toBeNull();
    await expect(LocationBatchProcessor.process([], { sink })).resolves.toBeNull();
    expect(sink.deliver).not.toHaveBeenCalled();
  });

  it("filtra coordenadas inválidas e remove duplicatas", async () => {
    const sink = createSink();
    const valid = locationWith(-3.73, -38.52, 1_700_000_000_000);

    await expect(
      LocationBatchProcessor.process([valid, valid, locationWith(91, -38.52, 1_700_000_000_001)], {
        receivedAt: 1_700_000_000_100,
        sink,
      }),
    ).resolves.toEqual({
      locations: [
        {
          accuracy: 5,
          altitude: null,
          heading: null,
          latitude: -3.73,
          longitude: -38.52,
          speed: null,
          timestamp: 1_700_000_000_000,
        },
      ],
      receivedAt: 1_700_000_000_100,
    });
    expect(sink.deliver).toHaveBeenCalledTimes(1);
  });

  it("retorna nulo quando todas as coordenadas são inválidas", async () => {
    const sink = createSink();

    await expect(
      LocationBatchProcessor.process([locationWith(91, -38.52, 1_700_000_000_000)], { sink }),
    ).resolves.toBeNull();
    expect(sink.deliver).not.toHaveBeenCalled();
  });

  it("converte falha de entrega em erro de background e preserva o lote", async () => {
    const deliver = jest.fn<LocationBatchSink["deliver"]>(async () => {
      throw new Error("fila indisponível");
    });
    const sink = createSink(deliver);
    const batch = await LocationBatchProcessor.process(
      [locationWith(-3.73, -38.52, 1_700_000_000_000)],
      { receivedAt: 1_700_000_000_100, sink },
    );

    expect(batch).not.toBeNull();
    expect(mockedHandleError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Falha ao entregar lote de localização: fila indisponível",
      }),
    );
  });
});
