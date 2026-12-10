import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockLoadDriver = jest.fn();
const mockLoadImage = jest.fn();
const mockDeleteAccount = jest.fn<() => Promise<boolean>>();
const mockLogout = jest.fn();

jest.mock("expo-router", () => ({
  router: { navigate: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useFocusEffect: (callback: () => void) => callback(),
}));
jest.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ isLoading: false, logout: mockLogout }) }));
jest.mock("@/hooks/useDriver", () => ({
  useDriver: () => ({
    driver: {
      bus: { plate: "ABC-1234" },
      completedTrips: 4,
      cpf: "12345678900",
      email: "driver@test.com",
      id: "driver-1",
      name: "Carlos Silva",
      prefecture: { id: "pref-1", name: "Prefeitura Central" },
      score: 5,
      status: "ON_ROUTE",
      trips: 6,
    },
    error: null,
    isLoading: false,
    loadDriver: mockLoadDriver,
  }),
}));
jest.mock("@/hooks/useUser", () => ({
  useUser: () => ({ deleteAccount: mockDeleteAccount, error: null }),
}));
jest.mock("@/hooks/useProfileImage", () => ({
  useProfileImage: () => ({
    error: null,
    image: null,
    isUploading: false,
    loadImage: mockLoadImage,
    uploadError: null,
    uploadImage: jest.fn(),
  }),
}));
jest.mock("@/presentation/shared/hooks/useUploadFilePicker", () => ({
  useUploadFilePicker: () => ({
    pickProfileImage: jest.fn<() => Promise<null>>().mockResolvedValue(null),
  }),
}));
jest.mock("@/presentation/shared/components/templates/profileTemplate", () => ({
  ProfileTemplate: (props: { actionGroups: { children: React.ReactNode }[]; name: string }) => {
    const { Text, View } = require("react-native");
    return (
      <View>
        <Text>{props.name}</Text>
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
    onConfirm,
    visible,
  }: {
    onConfirm: () => void;
    visible: boolean;
  }) => {
    if (!visible) return null;
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onConfirm}>
        <Text>Excluir motorista</Text>
      </Pressable>
    );
  },
}));

import { router } from "expo-router";
import DriverProfileScreen from "@/presentation/driver/screens/DriverProfileScreen";

const mockedRouter = jest.mocked(router);

describe("DriverProfileScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDeleteAccount.mockResolvedValue(true);
  });

  it("carrega motorista e abre ônibus, documentos e logout", async () => {
    const view = await render(<DriverProfileScreen />);
    expect(view.getByText("Carlos Silva")).toBeTruthy();
    expect(mockLoadDriver).toHaveBeenCalled();
    expect(mockLoadImage).toHaveBeenCalled();
    await fireEvent.press(view.getByText("Meu ônibus"));
    expect(mockedRouter.navigate).toHaveBeenCalledWith("/(private)/driver/profile/bus");
    await fireEvent.press(view.getByText("Documentos"));
    expect(mockedRouter.push).toHaveBeenCalledWith("/(private)/documents");
    await fireEvent.press(view.getByText("Sair da conta"));
    expect(mockLogout).toHaveBeenCalled();
  });

  it("confirma exclusão da conta do motorista", async () => {
    const view = await render(<DriverProfileScreen />);
    await fireEvent.press(view.getByText("Excluir conta"));
    await fireEvent.press(view.getByText("Excluir motorista"));
    await waitFor(() => expect(mockDeleteAccount).toHaveBeenCalled());
    expect(mockedRouter.replace).toHaveBeenCalledWith("/(auth)/login");
  });
});
