import { describe, expect, it, jest } from "@jest/globals";
import { Mapper } from "@/core/mappers/mappers";
import { profileImageMapper } from "@/core/mappers/profileImageMapper";
import { BusService } from "@/core/service/busService";
import { DriverService } from "@/core/service/driverService";
import { PrefectureService } from "@/core/service/prefectureService";
import { ProfileImageService } from "@/core/service/profileImageService";
import { getRequiredAccessToken } from "@/core/service/sessionTokenService";
import { StorageService } from "@/core/service/storageService";
import { UserService } from "@/core/service/userService";
import { HttpServerError } from "@/errors/errors";
import { BusRequest } from "@/http/request/busRequest";
import { PrefectureRequest } from "@/http/request/prefectureRequest";
import { ProfileImageRequest } from "@/http/request/profileImageRequest";
import { UserRequest } from "@/http/request/userRequest";

jest.mock("@/core/service/sessionTokenService", () => ({ getRequiredAccessToken: jest.fn() }));
jest.mock("@/http/request/busRequest", () => ({
  BusRequest: { getBus: jest.fn(), getBusByDriver: jest.fn() },
}));
jest.mock("@/http/request/prefectureRequest", () => ({
  PrefectureRequest: {
    getPrefectures: jest.fn(),
    getPrefecture: jest.fn(),
    changeUserPrefecture: jest.fn(),
  },
}));
jest.mock("@/http/request/profileImageRequest", () => ({
  ProfileImageRequest: { getMine: jest.fn(), uploadMine: jest.fn() },
}));
jest.mock("@/http/request/userRequest", () => ({
  UserRequest: { me: jest.fn(), update: jest.fn(), deleteAccount: jest.fn() },
}));
jest.mock("@/core/service/storageService", () => ({ StorageService: { clear: jest.fn() } }));
jest.mock("@/core/mappers/mappers", () => ({
  Mapper: {
    bus: { toEntity: jest.fn() },
    driver: { toEntity: jest.fn() },
    prefecture: { toEntity: jest.fn(), toEntityList: jest.fn() },
    user: { toEntity: jest.fn() },
  },
}));
jest.mock("@/core/mappers/profileImageMapper", () => ({
  profileImageMapper: { toEntity: jest.fn() },
}));

const token = "service-test-token";
const mockedToken = jest.mocked(getRequiredAccessToken);
const mockedBusRequest = jest.mocked(BusRequest);
const mockedPrefectureRequest = jest.mocked(PrefectureRequest);
const mockedProfileRequest = jest.mocked(ProfileImageRequest);
const mockedUserRequest = jest.mocked(UserRequest);
const mockedStorage = jest.mocked(StorageService);
const mockedMapper = jest.mocked(Mapper);
const mockedProfileMapper = jest.mocked(profileImageMapper);

describe("serviços de conta e transporte", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedToken.mockResolvedValue(token);
  });

  it("carrega e atualiza usuário usando token e mapper", async () => {
    const user = { id: "user-1" } as never;
    mockedUserRequest.me.mockResolvedValue({} as never);
    mockedUserRequest.update.mockResolvedValue({} as never);
    mockedMapper.user.toEntity.mockReturnValue(user);

    await expect(UserService.me()).resolves.toBe(user);
    await expect(
      UserService.update({
        cpf: "12345678901",
        email: "user@example.com",
        name: "Nome",
        prefectureId: "prefecture-1",
      }),
    ).resolves.toBe(user);
    expect(mockedUserRequest.me).toHaveBeenCalledWith(token);
    expect(mockedUserRequest.update).toHaveBeenCalledWith(token, expect.any(Object));
  });

  it("limpa o storage somente após excluir a conta", async () => {
    mockedUserRequest.deleteAccount.mockResolvedValue(undefined);
    mockedStorage.clear.mockResolvedValue(undefined);

    await expect(UserService.deleteAccount()).resolves.toBeUndefined();
    expect(mockedUserRequest.deleteAccount).toHaveBeenCalledWith(token);
    expect(mockedStorage.clear).toHaveBeenCalledTimes(1);
  });

  it("mapeia prefeitura e propaga a troca autenticada", async () => {
    const prefectureId = "prefecture-1";
    const prefecture = { id: prefectureId } as never;
    mockedPrefectureRequest.getPrefectures.mockResolvedValue([] as never);
    mockedPrefectureRequest.getPrefecture.mockResolvedValue({} as never);
    mockedPrefectureRequest.changeUserPrefecture.mockResolvedValue(undefined);
    mockedMapper.prefecture.toEntityList.mockReturnValue([prefecture]);
    mockedMapper.prefecture.toEntity.mockReturnValue(prefecture);

    await expect(PrefectureService.getPrefectures()).resolves.toEqual([prefecture]);
    await expect(PrefectureService.getPrefecture(prefectureId)).resolves.toBe(prefecture);
    await expect(PrefectureService.changeUserPrefecture(prefectureId)).resolves.toBeUndefined();
    expect(mockedPrefectureRequest.changeUserPrefecture).toHaveBeenCalledWith(token, prefectureId);
  });

  it("aceita veículo ausente para motorista, mas propaga outros erros", async () => {
    const driverId = "driver-1";
    const driver = { id: driverId } as never;
    mockedUserRequest.me.mockResolvedValue({ id: driverId } as never);
    mockedBusRequest.getBusByDriver.mockRejectedValue(new HttpServerError("ausente", 404));
    mockedMapper.driver.toEntity.mockReturnValue(driver);

    await expect(DriverService.me()).resolves.toBe(driver);
    expect(mockedMapper.driver.toEntity).toHaveBeenCalledWith({ id: driverId }, null);

    mockedBusRequest.getBusByDriver.mockRejectedValue(new Error("falha do veículo"));
    await expect(DriverService.me()).rejects.toThrow("falha do veículo");
  });

  it("carrega e envia imagem de perfil, tratando ausência como nulo", async () => {
    const image = { id: "image-1" } as never;
    mockedProfileRequest.getMine.mockRejectedValue(new HttpServerError("ausente", 404));
    mockedProfileRequest.uploadMine.mockResolvedValue({} as never);
    mockedProfileMapper.toEntity.mockReturnValue(image);

    await expect(ProfileImageService.getMine()).resolves.toBeNull();
    await expect(
      ProfileImageService.uploadMine({ uri: "file:///image.jpg" } as never),
    ).resolves.toBe(image);
    expect(mockedProfileRequest.uploadMine).toHaveBeenCalledWith(token, expect.any(Object));
  });

  it("busca ônibus autenticado e mapeia a resposta", async () => {
    const busId = "bus-1";
    const bus = { id: busId } as never;
    mockedBusRequest.getBus.mockResolvedValue({} as never);
    mockedMapper.bus.toEntity.mockReturnValue(bus);

    await expect(BusService.getBus(busId)).resolves.toBe(bus);
    expect(mockedBusRequest.getBus).toHaveBeenCalledWith(token, busId);
  });
});
