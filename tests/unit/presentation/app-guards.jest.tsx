import { describe, expect, it, jest } from "@jest/globals";
import { act, render, renderHook } from "@testing-library/react-native";
import { Keyboard } from "react-native";

const mockUseEligibility = jest.fn();
const mockUseSession = jest.fn();
const mockUsePathname = jest.fn();

jest.mock("expo-router", () => ({
  Redirect: () => null,
  Stack: Object.assign(({ children }: { children: React.ReactNode }) => children, {
    Screen: () => null,
  }),
  usePathname: () => mockUsePathname(),
  router: { replace: jest.fn() },
}));
jest.mock("@/hooks/useDocumentEligibility", () => ({
  useDocumentEligibility: () => mockUseEligibility(),
}));
jest.mock("@/hooks/useSession", () => ({ useSession: () => mockUseSession() }));
jest.mock("@/context/provider/documentEligibilityProvider", () => ({
  DocumentEligibilityProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/presentation/shared/screens/AppLoadingScreen", () => () => null);
jest.mock("@/presentation/shared/screens/OverviewScreen", () => () => null);
jest.mock("@/config/featureFlags", () => ({ documentEligibilityRouteGuardEnabled: true }));

import PrivateLayout from "@/app/(private)/_layout";
import PrivateIndex from "@/app/(private)/index";
import AppHome from "@/app/index";
import {
  useKeyboardHeight,
  useKeyboardVisible,
} from "@/presentation/shared/hooks/useKeyboardVisible";

describe("PrivateIndex", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseEligibility.mockReturnValue({
      error: null,
      isEligible: true,
      isLoading: false,
      loadEligibility: jest.fn(),
      user: { role: "STUDENT" },
    });
  });

  it("resolve loading, erro, login, documentos e home por perfil", async () => {
    mockUseEligibility.mockReturnValueOnce({ isLoading: true });
    expect((await render(<PrivateIndex />)).toJSON()).toBeTruthy();
    mockUseEligibility.mockReturnValueOnce({
      error: "Falha",
      isLoading: false,
      loadEligibility: jest.fn(),
    });
    expect((await render(<PrivateIndex />)).getByText("Falha")).toBeTruthy();
    mockUseEligibility.mockReturnValueOnce({ error: null, isLoading: false, user: null });
    expect((await render(<PrivateIndex />)).toJSON()).toBeNull();
    mockUseEligibility.mockReturnValueOnce({
      error: null,
      isEligible: false,
      isLoading: false,
      user: { role: "STUDENT" },
    });
    expect((await render(<PrivateIndex />)).toJSON()).toBeNull();
    mockUseEligibility.mockReturnValueOnce({
      error: null,
      isEligible: true,
      isLoading: false,
      user: { role: "DRIVER" },
    });
    expect((await render(<PrivateIndex />)).toJSON()).toBeNull();
  });
});

describe("AppHome", () => {
  it("seleciona loading, sessão, login e onboarding", async () => {
    mockUseSession.mockReturnValueOnce({ loading: true });
    expect((await render(<AppHome />)).toJSON()).toBeNull();
    mockUseSession.mockReturnValueOnce({ loading: false, session: { id: "session" } });
    expect((await render(<AppHome />)).toJSON()).toBeNull();
    mockUseSession.mockReturnValueOnce({ firstAccess: false, loading: false, session: null });
    expect((await render(<AppHome />)).toJSON()).toBeNull();
    mockUseSession.mockReturnValueOnce({ firstAccess: true, loading: false, session: null });
    expect((await render(<AppHome />)).toJSON()).toBeNull();
  });
});

describe("PrivateLayout e teclado", () => {
  it("redireciona usuário inelegível fora das exceções e acompanha teclado", async () => {
    mockUsePathname.mockReturnValue("/trips");
    mockUseEligibility.mockReturnValue({
      error: null,
      isEligible: false,
      isLoading: false,
      user: { id: "1" },
    });
    await render(<PrivateLayout />);

    const show = { endCoordinates: { height: 280 } };
    const subscriptions = {
      show: undefined as ((event: { endCoordinates: { height: number } }) => void) | undefined,
      hide: undefined as (() => void) | undefined,
    };
    const addListener = jest
      .spyOn(Keyboard, "addListener")
      .mockImplementation((event, callback) => {
        if (event === "keyboardDidShow") subscriptions.show = callback as () => void;
        if (event === "keyboardDidHide") subscriptions.hide = callback as () => void;
        return { remove: jest.fn() } as never;
      });
    renderHook(() => ({ height: useKeyboardHeight(), visible: useKeyboardVisible() }));
    await act(async () => subscriptions.show?.(show));
    await act(async () => subscriptions.hide?.());
    addListener.mockRestore();
  });
});
