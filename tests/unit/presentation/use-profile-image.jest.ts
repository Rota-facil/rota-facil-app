import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook } from "@testing-library/react-native";
import type { ProfileImageEntity } from "@/core/entity/profileImageEntity";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import { ProfileImageService } from "@/core/service/profileImageService";
import { useProfileImage } from "@/hooks/useProfileImage";

jest.mock("@/core/service/profileImageService", () => ({
  ProfileImageService: {
    getMine: jest.fn(),
    uploadMine: jest.fn(),
  },
}));

jest.mock("@/errors/handleError", () => ({
  handleError: jest.fn(),
}));

const mockedService = jest.mocked(ProfileImageService);
const image: ProfileImageEntity = {
  id: "image-1",
  originalFilename: "perfil.jpg",
  url: "https://files.example.com/perfil.jpg",
  createdAt: "2026-12-08T10:00:00Z",
};
const file: UploadFileEntity = {
  name: "perfil.jpg",
  type: "image/jpeg",
  uri: "file:///perfil.jpg",
};

describe("useProfileImage", () => {
  it("carrega e atualiza a foto após upload", async () => {
    mockedService.getMine.mockResolvedValue(null);
    mockedService.uploadMine.mockResolvedValue(image);
    const { result } = await renderHook(() => useProfileImage());

    await act(async () => {
      await result.current.loadImage();
      await result.current.uploadImage(file);
    });

    expect(result.current.image).toEqual(image);
    expect(result.current.error).toBeNull();
    expect(result.current.uploadError).toBeNull();
  });

  it("preserva a foto anterior quando o upload falha", async () => {
    mockedService.getMine.mockResolvedValue(image);
    mockedService.uploadMine.mockRejectedValue(new Error("Falha de rede"));
    const { result } = await renderHook(() => useProfileImage());

    await act(async () => {
      await result.current.loadImage();
    });

    await act(async () => {
      await result.current.uploadImage(file);
    });

    expect(result.current.image).toEqual(image);
    expect(result.current.uploadError).toBe("Falha de rede");
    expect(result.current.isUploading).toBe(false);
  });

  it("ignora um segundo upload enquanto o primeiro está em andamento", async () => {
    let resolveUpload: ((value: ProfileImageEntity) => void) | undefined;
    mockedService.uploadMine.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        }),
    );
    const { result } = await renderHook(() => useProfileImage());

    let firstUpload: Promise<ProfileImageEntity | null> | undefined;
    await act(async () => {
      firstUpload = result.current.uploadImage(file);
      const secondUpload = result.current.uploadImage(file);

      expect(await secondUpload).toBeNull();
      resolveUpload?.(image);
      await firstUpload;
    });

    expect(mockedService.uploadMine).toHaveBeenCalledTimes(1);
    expect(result.current.image).toEqual(image);
    expect(result.current.isUploading).toBe(false);
  });
});
