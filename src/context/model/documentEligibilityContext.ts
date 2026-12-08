import { createContext } from "react";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import type { UserEntity } from "@/core/entity/userEntity";

interface DocumentEligibilityContextData {
  readonly user: UserEntity | null;
  readonly document: UserDocumentEntity | null;
  readonly isEligible: boolean;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly loadEligibility: () => Promise<void>;
}

const DocumentEligibilityContext = createContext<DocumentEligibilityContextData | null>(null);

export type { DocumentEligibilityContextData };
export { DocumentEligibilityContext };
