import { describe, expect, it, jest } from "@jest/globals";

jest.mock("expo-document-picker", () => ({
  getDocumentAsync: jest.fn(),
}));

jest.mock("expo-image-picker", () => ({
  getMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
}));

import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { PermissionStatus } from "expo-modules-core";
import { SoftError } from "@/errors/errors";
import {
  pickDocumentFile,
  pickProfileImageFile,
} from "@/presentation/shared/hooks/useUploadFilePicker";

const getDocumentAsync = jest.mocked(DocumentPicker.getDocumentAsync);
const getMediaLibraryPermissionsAsync = jest.mocked(ImagePicker.getMediaLibraryPermissionsAsync);
const launchImageLibraryAsync = jest.mocked(ImagePicker.launchImageLibraryAsync);
const requestMediaLibraryPermissionsAsync = jest.mocked(
  ImagePicker.requestMediaLibraryPermissionsAsync,
);

describe("Seleção de arquivos para upload", () => {
  it("trata cancelamento do seletor de documentos sem erro", async () => {
    getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });

    await expect(pickDocumentFile()).resolves.toBeNull();
  });

  it("trata seletor de documentos sem itens como cancelamento", async () => {
    getDocumentAsync.mockResolvedValue({ canceled: false, assets: [] });

    await expect(pickDocumentFile()).resolves.toBeNull();
  });

  it("retorna um PDF normalizado", async () => {
    getDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [
        {
          lastModified: 0,
          mimeType: "application/pdf",
          name: "certificado.pdf",
          size: 100,
          uri: "file:///certificado.pdf",
        },
      ],
    });

    await expect(pickDocumentFile()).resolves.toMatchObject({
      name: "certificado.pdf",
      type: "application/pdf",
      uri: "file:///certificado.pdf",
    });
  });

  it("trata permissão de galeria negada como erro acionável", async () => {
    getMediaLibraryPermissionsAsync.mockResolvedValue({
      canAskAgain: false,
      expires: "never",
      granted: false,
      status: PermissionStatus.DENIED,
    });
    requestMediaLibraryPermissionsAsync.mockResolvedValue({
      canAskAgain: false,
      expires: "never",
      granted: false,
      status: PermissionStatus.DENIED,
    });

    await expect(pickProfileImageFile()).rejects.toBeInstanceOf(SoftError);
    expect(launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it("solicita a permissão de galeria quando ela ainda pode ser concedida", async () => {
    getMediaLibraryPermissionsAsync.mockResolvedValue({
      canAskAgain: true,
      expires: "never",
      granted: false,
      status: PermissionStatus.DENIED,
    });
    requestMediaLibraryPermissionsAsync.mockResolvedValue({
      canAskAgain: true,
      expires: "never",
      granted: true,
      status: PermissionStatus.GRANTED,
    });
    launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });

    await expect(pickProfileImageFile()).resolves.toBeNull();
    expect(requestMediaLibraryPermissionsAsync).toHaveBeenCalledWith(false);
    expect(launchImageLibraryAsync).toHaveBeenCalledTimes(1);
  });

  it("trata cancelamento do seletor de imagens sem erro", async () => {
    getMediaLibraryPermissionsAsync.mockResolvedValue({
      canAskAgain: false,
      expires: "never",
      granted: true,
      status: PermissionStatus.GRANTED,
    });
    launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });

    await expect(pickProfileImageFile()).resolves.toBeNull();
  });

  it("retorna uma imagem normalizada após permissão concedida", async () => {
    getMediaLibraryPermissionsAsync.mockResolvedValue({
      canAskAgain: true,
      expires: "never",
      granted: true,
      status: PermissionStatus.GRANTED,
    });
    launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [
        {
          fileName: "perfil.jpg",
          fileSize: 100,
          height: 100,
          mimeType: "image/jpeg",
          type: "image",
          uri: "file:///perfil.jpg",
          width: 100,
        },
      ],
    });

    await expect(pickProfileImageFile()).resolves.toMatchObject({
      name: "perfil.jpg",
      type: "image/jpeg",
      uri: "file:///perfil.jpg",
    });
  });

  it("rejeita documento selecionado com tipo incompatível", async () => {
    getDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [
        {
          lastModified: 0,
          mimeType: "text/plain",
          name: "arquivo.txt",
          size: 100,
          uri: "file:///arquivo.txt",
        },
      ],
    });

    await expect(pickDocumentFile()).rejects.toThrow();
  });
});
