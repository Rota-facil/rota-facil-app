import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type {
  BoardPointEntity,
  InstitutionEntity,
  PlacePageEntity,
} from "@/core/entity/placeEntity";
import { PlaceService } from "@/core/service/placeService";
import { usePlaces } from "@/hooks/usePlaces";

jest.mock("@/core/service/placeService", () => ({
  PlaceService: { getInstitutions: jest.fn(), getBoardPoints: jest.fn() },
}));

jest.mock("@/errors/handleError", () => ({ handleError: jest.fn() }));

const mockedPlaceService = jest.mocked(PlaceService);

describe("usePlaces", () => {
  beforeEach(() => jest.clearAllMocks());

  it("carrega instituições e pontos com suas paginações", async () => {
    const institution = { id: "institution-1" } as InstitutionEntity;
    const boardPoint = { id: "board-1" } as BoardPointEntity;
    const page = { size: 10, number: 0, totalElements: 1, totalPages: 1 } as PlacePageEntity;
    mockedPlaceService.getInstitutions.mockResolvedValue({ content: [institution], page });
    mockedPlaceService.getBoardPoints.mockResolvedValue({ content: [boardPoint], page });
    const { result } = await renderHook(() => usePlaces());

    await act(async () => {
      await result.current.loadInstitutions({ page: 0, size: 10 });
      await result.current.loadBoardPoints({ page: 0, size: 10 });
    });

    expect(result.current.institutions).toEqual([institution]);
    expect(result.current.boardPoints).toEqual([boardPoint]);
    expect(result.current.institutionsPage).toBe(page);
    expect(result.current.boardPointsPage).toBe(page);
  });

  it("converte falha de consulta em estado de erro e permite limpar os dados", async () => {
    mockedPlaceService.getInstitutions.mockRejectedValue(new Error("Falha de rede"));
    const { result } = await renderHook(() => usePlaces());

    await act(async () => {
      await result.current.loadInstitutions();
    });
    expect(result.current.error).toBe("Falha de rede");

    await act(async () => result.current.clearPlaces());
    expect(result.current.institutions).toEqual([]);
    expect(result.current.boardPoints).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});
