import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Linking } from "react-native";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { useUser } from "@/hooks/useUser";
import { useUserDocuments } from "@/hooks/useUserDocuments";
import { useUploadFilePicker } from "@/presentation/shared/hooks/useUploadFilePicker";
import UserDocumentsScreen from "@/presentation/shared/screens/UserDocumentsScreen";

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

jest.mock("expo-linear-gradient", () => ({
  LinearGradient: ({ children }: { children: ReactNode }) => children,
}));

jest.mock("expo-router", () => ({
  router: { navigate: jest.fn(), replace: jest.fn() },
  useFocusEffect: jest.fn(),
}));

jest.mock("@/hooks/useUser", () => ({
  useUser: jest.fn(),
}));

jest.mock("@/hooks/useUserDocuments", () => ({
  useUserDocuments: jest.fn(),
}));

jest.mock("@/presentation/shared/hooks/useUploadFilePicker", () => ({
  useUploadFilePicker: jest.fn(),
}));

const mockedUseUser = jest.mocked(useUser);
const mockedUseUserDocuments = jest.mocked(useUserDocuments);
const mockedUseUploadFilePicker = jest.mocked(useUploadFilePicker);
const mockedRouter = jest.mocked(router);

const user: UserEntity = {
  active: true,
  completedTrips: 0,
  cpf: "12345678901",
  createdAt: "2026-12-08T10:00:00Z",
  email: "student@example.com",
  id: "user-1",
  name: "Aluno Teste",
  prefecture: { id: "prefecture-1", name: "Fortaleza", region: "CE" },
  role: "STUDENT",
  score: 5,
};

const document: UserDocumentEntity = {
  createdAt: "2026-12-08T10:00:00Z",
  id: "document-1",
  kind: "ENROLLMENT_CERTIFICATE",
  originalFilename: "certificado.pdf",
  url: "https://files.example.com/certificado.pdf",
  validationStatus: "APPROVED",
};

const file: UploadFileEntity = {
  name: "certificado.pdf",
  type: "application/pdf",
  uri: "file:///certificado.pdf",
};

function configureScreen(
  overrides: Partial<ReturnType<typeof useUserDocuments>> = {},
  userOverride: UserEntity | null = user,
) {
  const loadUser = jest.fn<ReturnType<typeof useUser>["loadUser"]>(() =>
    Promise.resolve(userOverride),
  );
  const loadDocuments = jest.fn<ReturnType<typeof useUserDocuments>["loadDocuments"]>(() =>
    Promise.resolve(document),
  );
  const uploadDocument = jest.fn<ReturnType<typeof useUserDocuments>["uploadDocument"]>(() =>
    Promise.resolve(document),
  );
  const pickDocument = jest.fn<ReturnType<typeof useUploadFilePicker>["pickDocument"]>(() =>
    Promise.resolve(file),
  );

  mockedUseUser.mockReturnValue({
    error: null,
    isLoading: false,
    loadUser,
    updateUser: jest.fn<ReturnType<typeof useUser>["updateUser"]>(() => Promise.resolve(user)),
    deleteAccount: jest.fn<ReturnType<typeof useUser>["deleteAccount"]>(() =>
      Promise.resolve(true),
    ),
    clearUser: jest.fn<ReturnType<typeof useUser>["clearUser"]>(),
    user: userOverride,
  });
  mockedUseUserDocuments.mockReturnValue({
    document: null,
    error: null,
    isLoading: false,
    isUploading: false,
    loadDocuments,
    uploadDocument,
    uploadError: null,
    ...overrides,
  });
  mockedUseUploadFilePicker.mockReturnValue({
    pickDocument,
    pickProfileImage: jest.fn<ReturnType<typeof useUploadFilePicker>["pickProfileImage"]>(() =>
      Promise.resolve(file),
    ),
  });

  return { loadDocuments, loadUser, pickDocument, uploadDocument };
}

describe("UserDocumentsScreen", () => {
  it("mantém o loading enquanto o usuário ainda não foi carregado", async () => {
    configureScreen({}, null);
    const { getByText, queryByText } = await render(<UserDocumentsScreen />);

    expect(getByText("Carregando seus documentos...")).toBeTruthy();
    expect(queryByText("Meus documentos")).toBeNull();
  });

  it("mostra a pendência e envia o documento selecionado", async () => {
    const { pickDocument, uploadDocument } = configureScreen();
    const { getByText } = await render(<UserDocumentsScreen />);

    expect(getByText("Meus documentos")).toBeTruthy();
    expect(getByText("Nenhum documento enviado ainda.")).toBeTruthy();

    await fireEvent.press(getByText("Enviar documento"));

    expect(pickDocument).toHaveBeenCalledTimes(1);
    expect(uploadDocument).toHaveBeenCalledWith(file);
  });

  it("mostra erro de carregamento e permite tentar novamente", async () => {
    const { loadDocuments, loadUser } = configureScreen({ error: "Falha ao carregar documentos" });
    const { getByText } = await render(<UserDocumentsScreen />);

    expect(getByText("Não foi possível carregar seus documentos")).toBeTruthy();
    await fireEvent.press(getByText("Tentar novamente"));

    expect(loadUser).toHaveBeenCalled();
    expect(loadDocuments).toHaveBeenCalled();
  });

  it("não exibe falha quando o usuário cancela a seleção", async () => {
    const { pickDocument } = configureScreen();
    pickDocument.mockResolvedValue(null);
    const { getByText, queryByText } = await render(<UserDocumentsScreen />);

    await fireEvent.press(getByText("Enviar documento"));

    expect(queryByText("Falha no envio")).toBeNull();
    expect(pickDocument).toHaveBeenCalledTimes(1);
  });

  it("exibe o erro quando a seleção do arquivo falha", async () => {
    const { pickDocument } = configureScreen();
    pickDocument.mockRejectedValue(new Error("Arquivo inválido"));
    const { getByText } = await render(<UserDocumentsScreen />);

    await fireEvent.press(getByText("Enviar documento"));

    expect(getByText("Falha no envio")).toBeTruthy();
    expect(getByText("Arquivo inválido")).toBeTruthy();
  });

  it("exibe documento aprovado e permite abrir o arquivo", async () => {
    configureScreen({ document });
    const { getByText } = await render(<UserDocumentsScreen />);
    const canOpenURL = jest.spyOn(Linking, "canOpenURL").mockResolvedValue(true);
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

    expect(getByText("Aprovado")).toBeTruthy();
    await fireEvent.press(getByText("Abrir documento"));
    expect(canOpenURL).toHaveBeenCalledWith(document.url);
    expect(openURL).toHaveBeenCalledWith(document.url);
    canOpenURL.mockRestore();
    openURL.mockRestore();
  });

  it("trata documento de motorista, retry e falha ao abrir o arquivo", async () => {
    const driver = { ...user, role: "DRIVER" } as UserEntity;
    configureScreen({ document, uploadError: "Falha no envio" }, driver);
    const { getByText, getByLabelText } = await render(<UserDocumentsScreen />);
    const canOpenURL = jest.spyOn(Linking, "canOpenURL").mockResolvedValue(false);
    await fireEvent.press(getByText("Substituir documento"));
    await fireEvent.press(getByText("Abrir documento"));
    await fireEvent.press(getByLabelText("Voltar para o perfil"));
    expect(canOpenURL).toHaveBeenCalled();
    expect(mockedRouter.replace).toHaveBeenCalledWith("/(private)/driver/profile");
    canOpenURL.mockRestore();
  });
});
