import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: () => null,
}));

import type { UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import { UserDocumentCard } from "@/presentation/shared/components/molecules/userDocumentCard";

const approvedDocument: UserDocumentEntity = {
  createdAt: "2026-12-08T10:00:00Z",
  id: "document-1",
  kind: "ENROLLMENT_CERTIFICATE",
  originalFilename: "matricula.pdf",
  url: "https://example.test/document.pdf",
  validationStatus: "APPROVED",
};

describe("Cartão de documento do usuário", () => {
  it("explica quando o documento ainda não foi enviado", async () => {
    const { getByText } = await render(
      <UserDocumentCard
        document={null}
        isUploading={false}
        kind="ENROLLMENT_CERTIFICATE"
        onOpenDocument={jest.fn()}
        onUpload={jest.fn()}
        uploadError={null}
      />,
    );

    expect(getByText("Nenhum documento enviado ainda.")).toBeTruthy();
    expect(getByText("Enviar documento")).toBeTruthy();
  });

  it("exibe o status aprovado e dispara a ação de substituição", async () => {
    const onUpload = jest.fn();
    const onOpenDocument = jest.fn();
    const { getByText } = await render(
      <UserDocumentCard
        document={approvedDocument}
        isUploading={false}
        kind="ENROLLMENT_CERTIFICATE"
        onOpenDocument={onOpenDocument}
        onUpload={onUpload}
        uploadError={null}
      />,
    );

    expect(getByText("Aprovado")).toBeTruthy();
    await fireEvent.press(getByText("Abrir documento"));
    expect(onOpenDocument).toHaveBeenCalledTimes(1);
    await fireEvent.press(getByText("Substituir documento"));
    expect(onUpload).toHaveBeenCalledTimes(1);
  });
});
