import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));

import type { TripEntity } from "@/core/entity/tripEntity";
import { TripCard } from "@/presentation/shared/components/molecules/tripCard";

const trip = {
  bus: { driver: { name: "Motorista Silva" }, plate: "ABC-1234" },
  name: "Rota Centro",
  route: {
    boardPoints: [{ name: "Praça Central" }],
    institutions: [{ name: "Escola Municipal" }],
    going: "07:30",
    returning: "16:30",
    name: "Centro",
    shift: "MORNING",
  },
  students: 12,
  tripStatus: [{ progress: "STARTED" }],
} as TripEntity;

describe("TripCard", () => {
  it("mostra a viagem do estudante e dispara abertura", async () => {
    const onPress = jest.fn();
    const view = await render(<TripCard context="student" onPress={onPress} trip={trip} />);

    expect(view.getByText("Rota Centro")).toBeTruthy();
    expect(view.getByText("Motorista")).toBeTruthy();
    expect(view.getByText("Praça Central")).toBeTruthy();
    expect(view.getByText("Escola Municipal")).toBeTruthy();
    expect(view.getByText("Em andamento")).toBeTruthy();
    await fireEvent.press(view.getByText("Rota Centro"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("usa o rótulo operacional do motorista", async () => {
    const view = await render(<TripCard context="driver" onPress={jest.fn()} trip={trip} />);

    expect(view.getByText("Responsável pela condução")).toBeTruthy();
  });
});
