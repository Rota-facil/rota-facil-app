import { useContext } from "react";
import { DocumentEligibilityContext } from "@/context/model/documentEligibilityContext";

function useDocumentEligibility() {
  const context = useContext(DocumentEligibilityContext);

  if (!context) {
    throw new Error("useDocumentEligibility deve ser usado dentro do grupo privado");
  }

  return context;
}

export { useDocumentEligibility };
