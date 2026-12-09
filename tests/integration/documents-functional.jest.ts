import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { DocumentRequest } from "@/http/request/documentRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Documentos funcionais — DocumentRequest", () => {
  it("busca o certificado do usuário autenticado", async () => {
    MswServer.use(
      http.get(`${API_URL}/documents/enrollment-certificate`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        return HttpResponse.json({
          id: "certificate-a",
          fileName: "matricula.pdf",
          fileUrl: "https://files.example.com/matricula.pdf",
          category: "ENROLLMENT_CERTIFICATE",
          status: "APPROVED",
        });
      }),
    );

    await expect(DocumentRequest.fetchMyEnrollmentCertificate(ACCESS_TOKEN)).resolves.toMatchObject(
      {
        id: "certificate-a",
        status: "APPROVED",
      },
    );
  });

  it("envia a CNH como multipart e preserva a resposta de validação", async () => {
    MswServer.use(
      http.post(`${API_URL}/documents/cnh`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        expect(request.headers.get("content-type")).toContain("multipart/form-data");
        return HttpResponse.json({
          id: "cnh-a",
          fileName: "cnh.pdf",
          fileUrl: "https://files.example.com/cnh.pdf",
          category: "CNH",
          status: "PENDING",
        });
      }),
    );

    await expect(
      DocumentRequest.uploadCnh(ACCESS_TOKEN, {
        uri: "file:///tmp/cnh.pdf",
        name: "cnh.pdf",
        type: "application/pdf",
      }),
    ).resolves.toMatchObject({ id: "cnh-a", status: "PENDING" });
  });
});
