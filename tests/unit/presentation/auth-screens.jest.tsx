import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockLogin = jest.fn();
const mockGoogleLogin = jest.fn();
const mockRegister = jest.fn();
const mockLoadPrefectures = jest.fn();

jest.mock("expo-linear-gradient", () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: ({ name }: { name: string }) => {
    const { Text } = require("react-native");
    return <Text>{name}</Text>;
  },
}));
jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));
jest.mock("@/presentation/shared/components/atoms/logo", () => () => null);
jest.mock("@/hooks/useAuth", () => ({ useAuth: jest.fn() }));
jest.mock("@/hooks/usePrefecture", () => ({ usePrefecture: jest.fn() }));
jest.mock("@/presentation/shared/components/organism/loginForm", () => ({
  LoginForm: ({ onGoogleLogin, onSubmit }: { onGoogleLogin: () => void; onSubmit: () => void }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <>
        <Pressable onPress={onSubmit}>
          <Text>submit login</Text>
        </Pressable>
        <Pressable onPress={onGoogleLogin}>
          <Text>google login</Text>
        </Pressable>
      </>
    );
  },
}));
jest.mock("@/presentation/shared/components/organism/registerForm", () => ({
  RegisterForm: ({ onSubmit }: { onSubmit: () => void }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable onPress={onSubmit}>
        <Text>submit register</Text>
      </Pressable>
    );
  },
}));

import { useAuth } from "@/hooks/useAuth";
import { usePrefecture } from "@/hooks/usePrefecture";
import LoginScreen from "@/presentation/shared/screens/LoginScreen";
import RegisterScreen from "@/presentation/shared/screens/RegisterScreen";

const mockUseAuth = jest.mocked(useAuth);
const mockUsePrefecture = jest.mocked(usePrefecture);

describe("telas de autenticação", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      isLoading: false,
      login: mockLogin,
      loginWithGoogle: mockGoogleLogin,
      messageError: null,
      register: mockRegister,
    } as unknown as ReturnType<typeof useAuth>);
    mockUsePrefecture.mockReturnValue({
      error: null,
      isLoading: false,
      loadPrefectures: mockLoadPrefectures,
      prefectures: [],
    } as unknown as ReturnType<typeof usePrefecture>);
  });

  it("compõe login e encaminha submit e autenticação Google", async () => {
    const view = await render(<LoginScreen />);
    expect(view.getByText("Bem vindo de volta")).toBeTruthy();
    await fireEvent.press(view.getByText("submit login"));
    await fireEvent.press(view.getByText("google login"));
    expect(mockGoogleLogin).toHaveBeenCalled();
  });

  it("carrega prefeituras, submete cadastro e volta para o login", async () => {
    const view = await render(<RegisterScreen />);
    await waitFor(() => expect(mockLoadPrefectures).toHaveBeenCalled());
    expect(view.getByText("Crie sua conta")).toBeTruthy();
    await fireEvent.press(view.getByText("submit register"));
    expect(view.getByText("arrow-back")).toBeTruthy();
  });
});
