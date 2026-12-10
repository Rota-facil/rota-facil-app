import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { Text } from "react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-linear-gradient", () => {
  const { View } = require("react-native");
  return { LinearGradient: View };
});
jest.mock("expo-image", () => {
  const { Image } = require("react-native");
  return { Image };
});

import { ProfileTemplate } from "@/presentation/shared/components/templates/profileTemplate";

const baseProps = {
  actionGroups: [],
  email: "ana@test.com",
  name: "Ana Souza",
  roleLabel: "Estudante",
};

describe("ProfileTemplate", () => {
  it("exibe os estados de carregamento, erro e perfil vazio", async () => {
    const loading = await render(<ProfileTemplate {...baseProps} loading />);
    expect(loading.getByText("Carregando perfil...")).toBeTruthy();

    const error = await render(<ProfileTemplate {...baseProps} error="Falha de rede" />);
    expect(error.getByText("Não foi possível carregar")).toBeTruthy();
    expect(error.getByText("Falha de rede")).toBeTruthy();

    const empty = await render(
      <ProfileTemplate {...baseProps} emptyMessage="Usuário não encontrado" />,
    );
    expect(empty.getByText("Perfil indisponível")).toBeTruthy();
    expect(empty.getByText("Usuário não encontrado")).toBeTruthy();
  });

  it("renderiza identidade, métricas, informações, ações e rodapé", async () => {
    const onChangeProfileImage = jest.fn();
    const { getByLabelText, getByText } = await render(
      <ProfileTemplate
        {...baseProps}
        actionGroups={[{ children: <Text>Ação disponível</Text>, title: "Conta" }]}
        footer="Rota Fácil · Estudante"
        infoItems={[{ icon: "badge", label: "CPF", value: "123.456.789-00" }]}
        metrics={[{ icon: "star-outline", label: "pontos", value: "10" }]}
        onChangeProfileImage={onChangeProfileImage}
        organization="Prefeitura Central"
      />,
    );

    expect(getByText("AS")).toBeTruthy();
    expect(getByText("Prefeitura Central")).toBeTruthy();
    expect(getByText("10")).toBeTruthy();
    expect(getByText("123.456.789-00")).toBeTruthy();
    expect(getByText("Ação disponível")).toBeTruthy();
    expect(getByText("Rota Fácil · Estudante")).toBeTruthy();
    await fireEvent.press(getByLabelText("Adicionar foto de perfil"));
    expect(onChangeProfileImage).toHaveBeenCalledTimes(1);
  });

  it("exibe upload, imagem carregada e fallback após falha da imagem", async () => {
    const onImageError = jest.fn();
    const view = await render(
      <ProfileTemplate
        {...baseProps}
        isUploadingProfileImage
        onProfileImageError={onImageError}
        profileImageError="Não foi possível atualizar a foto"
        profileImageUrl="https://example.test/profile.png"
      />,
    );

    expect(view.getByLabelText("Foto de perfil")).toBeTruthy();
    expect(view.getByText("Não foi possível atualizar a foto")).toBeTruthy();
    const image = view.getByLabelText("Foto de perfil");
    fireEvent(image, "onError");
    expect(onImageError).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(view.getByText("AS")).toBeTruthy());
  });
});
