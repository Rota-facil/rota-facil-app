import { describe, expect, it, jest } from "@jest/globals";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { DocumentEligibilityProvider } from "@/context/provider/documentEligibilityProvider";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { DocumentService } from "@/core/service/documentService";
import { UserService } from "@/core/service/userService";
import { useDocumentEligibility } from "@/hooks/useDocumentEligibility";
import { useSession } from "@/hooks/useSession";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));
jest.mock("@/hooks/useSession", () => ({ useSession: jest.fn() }));
jest.mock("@/core/service/documentService", () => ({
  DocumentService: { getRequiredDocumentsForCurrentUser: jest.fn() },
}));
jest.mock("@/core/service/userService", () => ({ UserService: { me: jest.fn() } }));

const mockedPathname = jest.mocked(usePathname);
const mockedSession = jest.mocked(useSession);
const mockedDocumentService = jest.mocked(DocumentService);
const mockedUserService = jest.mocked(UserService);

describe("DocumentEligibilityProvider", () => {
  const user = { id: "user-1", role: "STUDENT" } as UserEntity;
  const approvedDocument = { validationStatus: "APPROVED" } as UserDocumentEntity;
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <DocumentEligibilityProvider>{children}</DocumentEligibilityProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockedPathname.mockReturnValue("/(private)/students/home");
    mockedSession.mockReturnValue({ session: { accessToken: "token" } } as never);
    mockedUserService.me.mockResolvedValue(user);
    mockedDocumentService.getRequiredDocumentsForCurrentUser.mockResolvedValue([approvedDocument]);
  });

  it("carrega usuário e documento aprovado", async () => {
    const { result } = await renderHook(() => useDocumentEligibility(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.user).toBe(user);
    expect(result.current.document).toBe(approvedDocument);
    expect(result.current.isEligible).toBe(true);
  });

  it("limpa elegibilidade quando não há sessão", async () => {
    mockedSession.mockReturnValue({ session: null } as never);
    const { result } = await renderHook(() => useDocumentEligibility(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.user).toBeNull();
    expect(result.current.document).toBeNull();
    expect(result.current.error).toBeNull();
    expect(mockedUserService.me).not.toHaveBeenCalled();
  });

  it("não consulta documentos na rota de documentos", async () => {
    mockedPathname.mockReturnValue("/(private)/documents");
    const { result } = await renderHook(() => useDocumentEligibility(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockedUserService.me).not.toHaveBeenCalled();
    expect(mockedDocumentService.getRequiredDocumentsForCurrentUser).not.toHaveBeenCalled();
  });

  it("expõe erro técnico sem marcar usuário como elegível", async () => {
    mockedDocumentService.getRequiredDocumentsForCurrentUser.mockRejectedValue(new Error("Falha"));
    const { result } = await renderHook(() => useDocumentEligibility(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe("Falha");
    expect(result.current.isEligible).toBe(false);
  });

  it("permite recarregar a elegibilidade explicitamente", async () => {
    const { result } = await renderHook(() => useDocumentEligibility(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.loadEligibility();
    });
    expect(mockedUserService.me).toHaveBeenCalledTimes(2);
    expect(mockedDocumentService.getRequiredDocumentsForCurrentUser).toHaveBeenCalledTimes(2);
  });
});
