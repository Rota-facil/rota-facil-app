import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";
import { useForm } from "react-hook-form";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock("@/presentation/shared/hooks/useKeyboardVisible", () => ({
  useKeyboardVisible: () => false,
}));
jest.mock("@/presentation/shared/components/atoms/systemButton", () => {
  const { Pressable, Text } = require("react-native");
  return {
    SystemButton: ({
      disabled,
      onPress,
      title,
    }: {
      disabled?: boolean;
      onPress: () => void;
      title: string;
    }) => (
      <Pressable disabled={disabled} onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    ),
  };
});

import type { NotificationEntity } from "@/core/entity/notificationEntity";
import type { PrefectureEntity } from "@/core/entity/prefectureEntity";
import { DriverPrivateTabBar } from "@/presentation/driver/components/organisms/driverPrivateTabBar";
import { PrefectureSelect } from "@/presentation/shared/components/atoms/prefectureSelect";
import { DestructiveConfirmation } from "@/presentation/shared/components/molecules/destructiveConfirmation";
import { HomeNotifications } from "@/presentation/shared/components/organisms/homeNotifications";
import { StudentPrivateTabBar } from "@/presentation/student/components/organisms/studentPrivateTabBar";

const prefectures: PrefectureEntity[] = [
  { id: "pref-1", name: "Prefeitura A", region: "Região Norte" },
  { id: "pref-2", name: "Prefeitura B", region: "Região Sul" },
];

function PrefectureForm() {
  const { control } = useForm<{ prefectureId: string }>({ defaultValues: { prefectureId: "" } });
  return (
    <PrefectureSelect
      control={control}
      name="prefectureId"
      label="PREFEITURA"
      placeholder="Selecione a prefeitura"
      prefectures={prefectures}
    />
  );
}

function EmptyPrefectureForm() {
  const { control } = useForm<{ prefectureId: string }>({ defaultValues: { prefectureId: "" } });
  return (
    <PrefectureSelect
      control={control}
      name="prefectureId"
      label="PREFEITURA"
      placeholder="Selecione a prefeitura"
      prefectures={[]}
    />
  );
}

describe("PrefectureSelect", () => {
  it("abre a lista, seleciona prefeitura e exibe estado vazio", async () => {
    const view = await render(<PrefectureForm />);
    await fireEvent.press(view.getByText("Selecione a prefeitura"));
    await fireEvent.press(view.getByText("Prefeitura A"));
    expect(view.getByText("Prefeitura A")).toBeTruthy();

    const empty = await render(<EmptyPrefectureForm />);
    await fireEvent.press(empty.getByText("Selecione a prefeitura"));
    expect(empty.getByText("Nenhuma prefeitura disponível.")).toBeTruthy();
  });
});

describe("DestructiveConfirmation", () => {
  it("libera a confirmação somente com o texto esperado e permite cancelar", async () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const view = await render(
      <DestructiveConfirmation
        actionLabel="Excluir conta"
        confirmationText="EXCLUIR"
        description="A conta será removida."
        onCancel={onCancel}
        onConfirm={onConfirm}
        title="Excluir conta"
        visible
      />,
    );
    await fireEvent.press(view.getAllByText("Excluir conta")[1]);
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.changeText(view.getByPlaceholderText("EXCLUIR"), "EXCLUIR");
    await fireEvent.press(view.getAllByText("Excluir conta")[1]);
    await fireEvent.press(view.getByText("Cancelar"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("DriverPrivateTabBar", () => {
  it("navega para abas não selecionadas e ignora a aba atual", async () => {
    const navigate = jest.fn();
    const state = {
      index: 0,
      routes: [
        { key: "home", name: "home/index" },
        { key: "trips", name: "trips/index" },
        { key: "map", name: "map/index" },
        { key: "notifications", name: "notifications/index" },
        { key: "profile", name: "profile/index" },
      ],
    };
    const view = await render(
      <DriverPrivateTabBar
        descriptors={{} as never}
        insets={{ bottom: 0, left: 0, right: 0, top: 0 }}
        navigation={{ navigate } as never}
        state={state as never}
      />,
    );
    await fireEvent.press(view.getByLabelText("Inicio"));
    await fireEvent.press(view.getByLabelText("Viagens"));
    await fireEvent.press(view.getByLabelText("Rota"));
    expect(navigate).toHaveBeenCalledWith("trips/index");
    expect(navigate).toHaveBeenCalledWith("map/index");
  });
});

describe("StudentPrivateTabBar e HomeNotifications", () => {
  it("navega na aba do estudante e renderiza estados de avisos", async () => {
    const navigate = jest.fn();
    const state = {
      index: 0,
      routes: [
        { key: "home", name: "home/index" },
        { key: "trips", name: "trips/index" },
        { key: "map", name: "map/index" },
        { key: "notifications", name: "notifications/index" },
        { key: "profile", name: "profile/index" },
      ],
    };
    const tabs = await render(
      <StudentPrivateTabBar
        descriptors={{} as never}
        insets={{ bottom: 0, left: 0, right: 0, top: 0 }}
        navigation={{ navigate } as never}
        state={state as never}
      />,
    );
    await fireEvent.press(tabs.getByLabelText("Mapa"));
    expect(navigate).toHaveBeenCalledWith("map/index");

    const onViewAll = jest.fn();
    const loading = await render(
      <HomeNotifications error={null} isLoading notifications={[]} onViewAll={onViewAll} />,
    );
    expect(loading.getByText("Carregando avisos...")).toBeTruthy();
    const error = await render(
      <HomeNotifications
        error="Falha"
        isLoading={false}
        notifications={[]}
        onViewAll={onViewAll}
      />,
    );
    expect(error.getByText("Avisos indisponíveis")).toBeTruthy();
    const notification = {
      createdAt: "data-invalida",
      id: "notification-1",
      message: "O ônibus saiu.",
      notificationType: "TRIP_STARTED",
      priority: "HIGH",
      read: false,
      recipientId: "user-1",
      recipientType: "STUDENT",
      targetId: "trip-1",
      targetType: "TRIP",
      title: "Viagem iniciada",
    } as NotificationEntity;
    const content = await render(
      <HomeNotifications
        error={null}
        isLoading={false}
        notifications={[notification]}
        onViewAll={onViewAll}
      />,
    );
    expect(content.getByText("Recente")).toBeTruthy();
    await fireEvent.press(content.getByText("Ver todos"));
    expect(onViewAll).toHaveBeenCalled();
  });
});
