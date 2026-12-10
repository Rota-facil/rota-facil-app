import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockLoadTrip = jest.fn<() => Promise<TripEntity | null>>();
const mockLoadTripStudents = jest.fn<() => Promise<SimpleTripUserEntity[] | null>>();
const mockLoadUser = jest.fn<() => Promise<UserEntity | null>>();
const mockInitTrip = jest.fn<() => Promise<TripEntity | null>>();
const mockInitTripReturn = jest.fn<() => Promise<TripEntity | null>>();
const mockCancelTrip = jest.fn<() => Promise<TripEntity | null>>();
const mockEvaluateStudent = jest
  .fn<() => Promise<{ id: string }>>()
  .mockResolvedValue({ id: "evaluation-1" });

jest.mock("@expo/vector-icons", () => ({ MaterialIcons: () => null }));
jest.mock("expo-router", () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = require("react");
    useEffect(callback, []);
  },
}));
jest.mock("@/hooks/useDocumentEligibility", () => ({
  useDocumentEligibility: () => ({ isEligible: true }),
}));
jest.mock("@/hooks/useTrips", () => ({
  useTrips: () => ({
    error: null,
    isLoading: false,
    loadTrip: mockLoadTrip,
    trip: {
      bus: { driver: { id: "driver-1", name: "Carlos" } },
      id: "trip-1",
      route: { boardPoints: [], institutions: [] },
      tripStatus: [{ progress: "STARTED" }],
    },
  }),
}));
jest.mock("@/hooks/useDriverTrips", () => ({
  useDriverTrips: () => ({
    cancelTrip: mockCancelTrip,
    cancelTripError: null,
    evaluateStudent: mockEvaluateStudent,
    evaluateStudentError: null,
    initTrip: mockInitTrip,
    initTripError: null,
    initTripReturn: mockInitTripReturn,
    isLoading: false,
    loadTripStudents: mockLoadTripStudents,
    students: [
      {
        id: "student-1",
        institutionName: "Escola",
        user: { email: "ana@test.com", id: "student-1", name: "Ana" },
      },
    ],
  }),
}));
jest.mock("@/presentation/shared/components/templates/tripDetailsTemplate/utils", () => ({
  getTripDetailsPermissions: jest.fn(() => ({
    canCancelTrip: true,
    canOpenNavigation: true,
    canRateStudents: true,
    canShowCheckInQrCode: true,
    canStartTrip: true,
  })),
  isTripWaitingReturn: jest.fn(() => false),
}));
jest.mock("@/hooks/useUser", () => ({
  useUser: () => ({
    isLoading: false,
    loadUser: mockLoadUser,
    user: { id: "driver-1", role: "DRIVER" },
  }),
}));
jest.mock("@/presentation/shared/hooks/useKeyboardVisible", () => ({ useKeyboardHeight: () => 0 }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock("@/presentation/shared/components/atoms/systemButton", () => {
  const { Pressable, Text } = require("react-native");
  return {
    SystemButton: ({ onPress, title }: { onPress: () => void; title: string }) => (
      <Pressable onPress={onPress}>
        <Text>{title}</Text>
      </Pressable>
    ),
  };
});
jest.mock("@/presentation/shared/components/molecules/qrCodeDisplay", () => ({
  QrCodeDisplay: ({ title }: { title: string }) => {
    const { Text } = require("react-native");
    return <Text>{title}</Text>;
  },
}));
jest.mock("@/presentation/shared/components/templates/tripDetailsTemplate", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    TripDetailsTemplate: (props: {
      onBack: () => void;
      onRefresh: () => void;
      onRetry: () => void;
      onEvaluateStudent?: (student: SimpleTripUserEntity) => void;
      students?: SimpleTripUserEntity[];
      roleActions?: React.ReactNode;
    }) => (
      <View>
        <Pressable onPress={props.onBack}>
          <Text>back</Text>
        </Pressable>
        <Pressable onPress={props.onRefresh}>
          <Text>refresh</Text>
        </Pressable>
        <Pressable onPress={props.onRetry}>
          <Text>retry</Text>
        </Pressable>
        {props.roleActions}
        {props.students?.map((student) => (
          <Pressable key={student.id} onPress={() => props.onEvaluateStudent?.(student)}>
            <Text>evaluate {student.user.name}</Text>
          </Pressable>
        ))}
      </View>
    ),
  };
});

import { router } from "expo-router";
import type { SimpleTripUserEntity, TripEntity } from "@/core/entity/tripEntity";
import type { UserEntity } from "@/core/entity/userEntity";
import DriverTripDetailsScreen from "@/presentation/driver/screens/DriverTripDetailsScreen";

const mockRouter = jest.mocked(router);

const trip = {
  bus: { driver: { id: "driver-1", name: "Carlos" } },
  id: "trip-1",
  route: { boardPoints: [], institutions: [] },
  tripStatus: [{ progress: "STARTED" }],
} as unknown as TripEntity;
const user = { id: "driver-1", role: "DRIVER" } as UserEntity;
const student = {
  id: "student-1",
  institutionName: "Escola",
  user: { email: "ana@test.com", id: "student-1", name: "Ana" },
} as SimpleTripUserEntity;

describe("DriverTripDetailsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadTrip.mockResolvedValue(trip);
    mockLoadTripStudents.mockResolvedValue([]);
    mockLoadUser.mockResolvedValue(user);
    mockInitTrip.mockResolvedValue(trip);
    mockInitTripReturn.mockResolvedValue(trip);
    mockCancelTrip.mockResolvedValue(trip);
    mockEvaluateStudent.mockClear();
  });

  it("carrega, navega, atualiza e expõe operações do motorista", async () => {
    const view = await render(<DriverTripDetailsScreen shouldOpenQrCode tripId="trip-1" />);
    await waitFor(() => expect(mockLoadTrip).toHaveBeenCalledWith("trip-1"));
    await fireEvent.press(view.getByText("back"));
    await fireEvent.press(view.getByText("refresh"));
    await fireEvent.press(view.getByText("retry"));
    await fireEvent.press(view.getByText("Abrir navegação"));
    await fireEvent.press(view.getByText("Exibir QR Code"));
    expect(mockRouter.back).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith("/(private)/driver/map");
    expect(view.getByText("QR Code de check-in")).toBeTruthy();
  });

  it("inicia, cancela com justificativa e avalia um aluno", async () => {
    mockLoadTripStudents.mockResolvedValue([student]);
    const view = await render(<DriverTripDetailsScreen tripId="trip-1" />);
    await waitFor(() => expect(view.getByText("Iniciar viagem")).toBeTruthy());
    await fireEvent.press(view.getByText("Iniciar viagem"));
    await waitFor(() => expect(mockInitTrip).toHaveBeenCalledWith("trip-1"));

    await fireEvent.press(view.getByText("Cancelar viagem"));
    const cancellationReason =
      "Problema mecânico no veículo impede a execução segura da viagem hoje";
    await fireEvent.changeText(view.getByPlaceholderText(/Problema mecânico/), cancellationReason);
    await fireEvent.press(view.getByText("Confirmar"));
    await waitFor(() =>
      expect(mockCancelTrip).toHaveBeenCalledWith("trip-1", {
        reasonOfCancellation: cancellationReason,
      }),
    );

    await fireEvent.press(view.getByText("evaluate Ana"));
    await fireEvent.press(view.getByLabelText("Selecionar nota 5"));
    await fireEvent.press(view.getByText("Enviar avaliação"));
    await waitFor(() =>
      expect(mockEvaluateStudent).toHaveBeenCalledWith("student-1", {
        feedback: "",
        note: 5,
      }),
    );
  });
});
