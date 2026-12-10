import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render } from "@testing-library/react-native";

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("@/presentation/shared/components/templates/tripDetailsTemplate/utils", () => ({
  formatTripTime: (value: string) => value,
  getPrimaryInstitutionName: () => "Escola",
  getProgressSummary: () => ({ absent: 1, checkedIn: 1, pending: 1, total: 3 }),
  getTripStatusLabel: () => "Em andamento",
  isTripCancelled: () => false,
  isTripFinished: () => false,
  isTripInProgress: () => true,
  isTripNotStarted: () => false,
  isTripWaitingReturn: () => false,
}));
jest.mock(
  "@/presentation/student/components/organisms/studentHomeExperience/TripRoutePreview",
  () => ({ TripRoutePreview: () => null }),
);
jest.mock(
  "@/presentation/driver/components/organisms/driverHomeExperience/TripRoutePreview",
  () => ({ TripRoutePreview: () => null }),
);
jest.mock("@/presentation/student/components/organisms/studentHomeExperience/utils", () => ({
  getRouteContext: () => ({ description: "Rota ativa", directionLabel: "Ida" }),
  getStudentJourneySteps: () => [],
  getStudentMainState: () => ({
    accent: "#0D6BEE",
    border: "#0D6BEE",
    description: "Detalhes",
    eyebrow: "Viagem",
    icon: "directions-bus",
    iconBackground: "#EAF3FF",
    infoDescription: "Info",
    infoTitle: "Resumo",
    primaryAction: "check-in",
    title: "Viagem",
  }),
}));
jest.mock("@/presentation/driver/components/organisms/driverHomeExperience/utils", () => ({
  getDriverInfoDescription: () => "Info motorista",
  getDriverMainState: () => ({
    accent: "#0D6BEE",
    border: "#0D6BEE",
    description: "Operação",
    eyebrow: "Viagem",
    icon: "directions-bus",
    iconBackground: "#EAF3FF",
    infoDescription: "Info",
    infoTitle: "Resumo",
    title: "Viagem",
  }),
  getDriverOperationSteps: () => [],
  getRouteContext: () => ({ description: "Rota ativa", directionLabel: "Ida" }),
}));
jest.mock(
  "@/presentation/student/components/organisms/studentHomeExperience/HomePrimitives",
  () => {
    const { Pressable, Text, View } = require("react-native");
    return {
      HomeContextAction: ({ onPress, title }: { onPress: () => void; title: string }) => (
        <Pressable onPress={onPress}>
          <Text>{title}</Text>
        </Pressable>
      ),
      InfoPill: ({ label }: { label: string }) => <Text>{label}</Text>,
      JourneyPanel: () => null,
      ShortInfoPanel: ({ title }: { title: string }) => <Text>{title}</Text>,
      ActionErrorPanel: ({ message }: { message: string }) => <Text>{message}</Text>,
      OperationJourneyPanel: () => null,
      SecondaryAction: ({ label, onPress }: { label: string; onPress: () => void }) => (
        <Pressable onPress={onPress}>
          <Text>{label}</Text>
        </Pressable>
      ),
    };
  },
);
jest.mock("@/presentation/driver/components/organisms/driverHomeExperience/HomePrimitives", () => {
  const { Pressable, Text } = require("react-native");
  return {
    HomeContextAction: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    ),
    InfoPill: ({ label }: { label: string }) => <Text>{label}</Text>,
    JourneyPanel: () => null,
    ShortInfoPanel: ({ title }: { title: string }) => <Text>{title}</Text>,
    ActionErrorPanel: ({ message }: { message: string }) => <Text>{message}</Text>,
    OperationJourneyPanel: () => null,
    SecondaryAction: ({ label, onPress }: { label: string; onPress: () => void }) => (
      <Pressable onPress={onPress}>
        <Text>{label}</Text>
      </Pressable>
    ),
  };
});
jest.mock(
  "@/presentation/driver/components/organisms/driverHomeExperience/QrUnavailableModal",
  () => ({
    QrUnavailableModal: ({ visible }: { visible: boolean }) => {
      const { Text } = require("react-native");
      return visible ? <Text>QR indisponível</Text> : null;
    },
  }),
);

import type { TripEntity } from "@/core/entity/tripEntity";
import { DriverTripContext } from "@/presentation/driver/components/organisms/driverHomeExperience/DriverTripContext";
import { StudentTripContext } from "@/presentation/student/components/organisms/studentHomeExperience/StudentTripContext";

const trip = {
  bus: { plate: "ABC-1234" },
  id: "trip-1",
  name: "Rota",
  route: { boardPoints: [], institutions: [], going: "06:00", name: "Rota", returning: "12:00" },
  students: 3,
  tripStatus: [{ progress: "STARTED" }],
} as unknown as TripEntity;

describe("contextos de viagem da Home", () => {
  it("renderiza ações e dispara callbacks do estudante", async () => {
    const callbacks = { checkIn: jest.fn(), details: jest.fn(), map: jest.fn() };
    const view = await render(
      <StudentTripContext
        isPresenceLoading={false}
        onOpenCheckIn={callbacks.checkIn}
        onOpenMap={callbacks.map}
        onOpenTripDetails={callbacks.details}
        studentPresence={null}
        trip={trip}
      />,
    );
    await fireEvent.press(view.getByText("Realizar check-in"));
    expect(callbacks.checkIn).toHaveBeenCalled();
  });

  it("renderiza ações do motorista, erro e QR indisponível", async () => {
    const callbacks = {
      details: jest.fn(),
      navigation: jest.fn(),
      qr: jest.fn(),
      start: jest.fn(),
    };
    const view = await render(
      <DriverTripContext
        actionError="Falha"
        canOpenNavigation
        canShowCheckInQrCode={false}
        canStartTrip={false}
        isActionLoading={false}
        onOpenDetails={callbacks.details}
        onOpenNavigation={callbacks.navigation}
        onOpenQrCode={callbacks.qr}
        onStartTrip={callbacks.start}
        students={[]}
        trip={trip}
      />,
    );
    await fireEvent.press(view.getByText("Abrir navegação"));
    await fireEvent.press(view.getByText("QR Code"));
    expect(callbacks.navigation).toHaveBeenCalled();
    expect(view.getByText("QR indisponível")).toBeTruthy();
    expect(view.getByText("Falha")).toBeTruthy();
  });
});
