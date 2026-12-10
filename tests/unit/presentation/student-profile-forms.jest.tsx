import { describe, expect, it, jest } from "@jest/globals";
import { render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");
  return { LinearGradient: View };
});
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), navigate: jest.fn(), replace: jest.fn() },
}));
jest.mock("@/hooks/useUser", () => ({ useUser: jest.fn() }));
jest.mock("@/hooks/usePrefecture", () => ({ usePrefecture: jest.fn() }));
jest.mock("@/presentation/shared/components/atoms/prefectureSelect", () => ({
  PrefectureSelect: () => {
    const { Text } = require("react-native");
    return <Text>seletor de prefeitura</Text>;
  },
}));
jest.mock("@/presentation/shared/components/atoms/formInput", () => ({
  FormInput: () => {
    const { Text } = require("react-native");
    return <Text>campo de formulário</Text>;
  },
}));
jest.mock("@/presentation/shared/components/atoms/cpfInput", () => ({
  CpfInput: () => {
    const { Text } = require("react-native");
    return <Text>campo CPF</Text>;
  },
}));
jest.mock("@/presentation/shared/components/atoms/systemButton", () => ({
  SystemButton: ({ title }: { title: string }) => {
    const { Text } = require("react-native");
    return <Text>{title}</Text>;
  },
}));

import { usePrefecture } from "@/hooks/usePrefecture";
import { useUser } from "@/hooks/useUser";
import ChangeStudentPrefectureScreen from "@/presentation/student/screens/ChangeStudentPrefectureScreen";
import EditStudentProfileScreen from "@/presentation/student/screens/EditStudentProfileScreen";

const mockedUser = jest.mocked(useUser);
const mockedPrefecture = jest.mocked(usePrefecture);
const user = {
  active: true,
  cpf: "12345678900",
  email: "ana@test.com",
  id: "user-1",
  name: "Ana Souza",
  prefecture: { id: "pref-1", name: "Prefeitura Central" },
  role: "STUDENT",
};

function setUser(overrides: Record<string, unknown> = {}) {
  mockedUser.mockReturnValue({
    deleteAccount: jest.fn(),
    error: null,
    isLoading: false,
    loadUser: jest.fn(),
    updateUser: jest.fn(),
    user,
    ...overrides,
  } as unknown as ReturnType<typeof useUser>);
  mockedPrefecture.mockReturnValue({
    changeUserPrefecture: jest.fn(),
    error: null,
    isLoading: false,
    loadPrefectures: jest.fn(),
    prefectures: [{ id: "pref-2", name: "Prefeitura Nova" }],
  } as unknown as ReturnType<typeof usePrefecture>);
}

describe("Student profile form screens", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setUser();
  });

  it("renderiza carregamento e formulário de troca de prefeitura", async () => {
    setUser({ isLoading: true, user: null });
    const loading = await render(<ChangeStudentPrefectureScreen />);
    expect(loading.getByText("Carregando dados...")).toBeTruthy();
    setUser();
    const view = await render(<ChangeStudentPrefectureScreen />);
    expect(view.getByText("Trocar prefeitura")).toBeTruthy();
    expect(view.getByText("seletor de prefeitura")).toBeTruthy();
    expect(view.getByText("Confirmar alteração")).toBeTruthy();
  });

  it("renderiza loading, erro e campos editáveis do perfil", async () => {
    setUser({ isLoading: true, user: null });
    const loading = await render(<EditStudentProfileScreen />);
    expect(loading.getByText("Carregando dados...")).toBeTruthy();
    setUser({ error: "Dados inválidos" });
    const view = await render(<EditStudentProfileScreen />);
    expect(view.getByText("Editar perfil")).toBeTruthy();
    expect(view.getByText("Dados inválidos")).toBeTruthy();
    expect(view.getByText("campo CPF")).toBeTruthy();
    expect(view.getByText("Salvar alterações")).toBeTruthy();
  });
});
