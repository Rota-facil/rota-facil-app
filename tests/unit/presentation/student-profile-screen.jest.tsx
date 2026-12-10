import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockLoadUser = jest.fn();
const mockLoadImage = jest.fn();
const mockUploadImage = jest.fn();
const mockDeleteAccount = jest.fn<() => Promise<boolean>>();
const mockLogout = jest.fn();

jest.mock("expo-router", () => ({
  router: { navigate: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useFocusEffect: (callback: () => void) => callback(),
}));
jest.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ isLoading: false, logout: mockLogout }) }));
jest.mock("@/hooks/useUser", () => ({
  useUser: () => ({
    deleteAccount: mockDeleteAccount,
    error: null,
    isLoading: false,
    loadUser: mockLoadUser,
    user: {
      active: true,
      completedTrips: 8,
      cpf: "12345678900",
      createdAt: "2026-01-01",
      email: "ana@test.com",
      id: "user-1",
      name: "Ana Souza",
      prefecture: { id: "pref-1", name: "Prefeitura Central" },
      role: "STUDENT",
      score: 10,
    },
  }),
}));
jest.mock("@/hooks/useProfileImage", () => ({
  useProfileImage: () => ({
    error: null,
    image: null,
    isUploading: false,
    loadImage: mockLoadImage,
    uploadError: null,
    uploadImage: mockUploadImage,
  }),
}));
jest.mock("@/presentation/shared/hooks/useUploadFilePicker", () => ({
  useUploadFilePicker: () => ({
    pickProfileImage: jest.fn<() => Promise<null>>().mockResolvedValue(null),
  }),
}));
jest.mock("@/presentation/shared/components/templates/profileTemplate", () => ({
  ProfileTemplate: (props: {
    actionGroups: { children: React.ReactNode }[];
    email: string;
    name: string;
  }) => {
    const { Text, View } = require("react-native");
    return (
      <View>
        <Text>{props.name}</Text>
        <Text>{props.email}</Text>
        {props.actionGroups.map((group) => group.children)}
      </View>
    );
  },
}));
jest.mock("@/presentation/shared/components/molecules/profileActionItem", () => ({
  ProfileActionItem: ({ onPress, title }: { onPress: () => void; title: string }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    );
  },
}));
jest.mock("@/presentation/shared/components/molecules/destructiveConfirmation", () => ({
  DestructiveConfirmation: ({
    onCancel,
    onConfirm,
    visible,
  }: {
    onCancel: () => void;
    onConfirm: () => void;
    visible: boolean;
  }) => {
    if (!visible) return null;
    const { Pressable, Text, View } = require("react-native");
    return (
      <View>
        <Text>Confirmar exclusão</Text>
        <Pressable onPress={onConfirm}>
          <Text>Excluir conta agora</Text>
        </Pressable>
        <Pressable onPress={onCancel}>
          <Text>Cancelar exclusão</Text>
        </Pressable>
      </View>
    );
  },
}));

import { router } from "expo-router";
import StudentProfileScreen from "@/presentation/student/screens/StudentProfileScreen";

const mockedRouter = jest.mocked(router);

describe("StudentProfileScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDeleteAccount.mockResolvedValue(true);
  });

  it("carrega usuário, abre ações de navegação e encerra sessão", async () => {
    const view = await render(<StudentProfileScreen />);
    expect(view.getByText("Ana Souza")).toBeTruthy();
    expect(mockLoadUser).toHaveBeenCalled();
    expect(mockLoadImage).toHaveBeenCalled();
    await fireEvent.press(view.getByText("Editar perfil"));
    expect(mockedRouter.navigate).toHaveBeenCalledWith("/(private)/students/profile/edit");
    await fireEvent.press(view.getByText("Trocar prefeitura"));
    expect(mockedRouter.navigate).toHaveBeenCalledWith("/(private)/students/profile/prefecture");
    await fireEvent.press(view.getByText("Documentos"));
    expect(mockedRouter.push).toHaveBeenCalledWith("/(private)/documents");
    await fireEvent.press(view.getByText("Sair da conta"));
    expect(mockLogout).toHaveBeenCalled();
  });

  it("confirma exclusão e redireciona para login", async () => {
    const view = await render(<StudentProfileScreen />);
    await fireEvent.press(view.getByText("Excluir conta"));
    await fireEvent.press(view.getByText("Excluir conta agora"));
    await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalled());
    expect(mockedRouter.replace).toHaveBeenCalledWith("/(auth)/login");
  });
});
