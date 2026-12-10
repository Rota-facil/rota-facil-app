import { usePathname } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import { DocumentService } from "@/core/service/documentService";
import { UserService } from "@/core/service/userService";
import { getErrorMessage } from "@/errors/getErrorMessage";
import { useSession } from "@/hooks/useSession";
import { DocumentEligibilityContext } from "../model/documentEligibilityContext";

interface Props {
  readonly children: React.ReactNode;
}

function DocumentEligibilityProvider({ children }: Props) {
  const { session } = useSession();
  const pathname = usePathname();
  const [user, setUser] = useState<UserEntity | null>(null);
  const [document, setDocument] = useState<UserDocumentEntity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const isDocumentsRoute = pathname.includes("/documents");

  const loadEligibility = useCallback(async () => {
    if (!session) {
      setUser(null);
      setDocument(null);
      setError(null);
      return;
    }

    const currentRequestId = ++requestId.current;
    if (isDocumentsRoute) {
      setDocument(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const loadedUser = await UserService.me();

      if (currentRequestId !== requestId.current) return;

      setUser(loadedUser);

      const [loadedDocument] = await DocumentService.getRequiredDocumentsForCurrentUser(
        loadedUser.role,
      );

      if (currentRequestId !== requestId.current) return;

      setDocument(loadedDocument ?? null);
    } catch (cause: unknown) {
      if (currentRequestId === requestId.current) {
        setError(getErrorMessage(cause, "Não foi possível validar seus documentos."));
      }
    } finally {
      if (currentRequestId === requestId.current) setIsLoading(false);
    }
  }, [isDocumentsRoute, session]);

  useEffect(() => {
    void loadEligibility();
  }, [loadEligibility]);

  const value = useMemo(
    () => ({
      user,
      document,
      isEligible: Boolean(user && document?.validationStatus === "APPROVED"),
      isLoading: isLoading || Boolean(session && !isDocumentsRoute && !user && !error),
      error,
      loadEligibility,
    }),
    [document, error, isDocumentsRoute, isLoading, loadEligibility, session, user],
  );

  return (
    <DocumentEligibilityContext.Provider value={value}>
      {children}
    </DocumentEligibilityContext.Provider>
  );
}

export { DocumentEligibilityProvider };
