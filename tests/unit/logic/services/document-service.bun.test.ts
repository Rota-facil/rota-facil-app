import { describe, expect, it } from "bun:test";
import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import { areRequiredDocumentsApproved } from "@/core/service/documentEligibility";

const approvedCertificate: UserDocumentEntity = {
  id: "document-1",
  kind: "ENROLLMENT_CERTIFICATE",
  originalFilename: "certificado.pdf",
  url: "https://files.example.com/certificado.pdf",
  validationStatus: "APPROVED",
  createdAt: "2026-12-08T10:00:00Z",
};

const approvedCnh: UserDocumentEntity = {
  ...approvedCertificate,
  id: "document-2",
  kind: "CNH",
  originalFilename: "cnh.pdf",
};

describe("Elegibilidade documental", () => {
  it("libera estudante somente com certificado aprovado", () => {
    expect(areRequiredDocumentsApproved([approvedCertificate], "STUDENT")).toBe(true);
    expect(
      areRequiredDocumentsApproved(
        [{ ...approvedCertificate, validationStatus: "ANALYSIS" }],
        "STUDENT",
      ),
    ).toBe(false);
  });

  it("libera motorista somente com CNH aprovada", () => {
    expect(areRequiredDocumentsApproved([approvedCnh], "DRIVER")).toBe(true);
    expect(areRequiredDocumentsApproved([approvedCertificate], "DRIVER")).toBe(false);
  });

  it("mantém o bloqueio quando não há documentos", () => {
    expect(areRequiredDocumentsApproved([], "STUDENT")).toBe(false);
    expect(areRequiredDocumentsApproved([], "DRIVER")).toBe(false);
  });
});
