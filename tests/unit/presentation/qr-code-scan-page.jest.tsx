import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

const mockCheckInTrip = jest.fn<() => Promise<{ id: string }>>();
const mockParams = jest.fn();
const mockScanner = jest.fn();

jest.mock("expo-router", () => ({ useLocalSearchParams: () => mockParams() }));
jest.mock("@/hooks/useDocumentEligibility", () => ({
  useDocumentEligibility: () => ({ isEligible: true }),
}));
jest.mock("@/hooks/useTrips", () => ({
  useTrips: () => ({ checkInTrip: mockCheckInTrip }),
}));
jest.mock("@/presentation/shared/screens/QrCodeScannerScreen", () => ({
  QrCodeScannerScreen: (props: {
    onResult?: (result: unknown) => Promise<boolean>;
    title?: string;
  }) => {
    mockScanner(props);
    const { Pressable, Text } = require("react-native");
    return (
      <>
        <Text>{props.title ?? "sem título"}</Text>
        {props.onResult ? (
          <Pressable
            onPress={() => void props.onResult?.({ tripId: "trip-1", type: "trip-check-in" })}
          >
            <Text>scan</Text>
          </Pressable>
        ) : null}
      </>
    );
  },
}));

import QrCodeScanPage from "@/app/(private)/qr-code/scan";

describe("QrCodeScanPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams.mockReturnValue({
      description: ["Leia o código"],
      expectedTripId: ["trip-1"],
      expectedType: ["trip-check-in"],
      title: ["Check-in"],
    });
    mockCheckInTrip.mockResolvedValue({ id: "trip-1" });
  });

  it("normaliza parâmetros em arrays e confirma check-in", async () => {
    const view = await render(<QrCodeScanPage />);
    expect(view.getByText("Check-in")).toBeTruthy();
    await fireEvent.press(view.getByText("scan"));
    await waitFor(() => expect(mockCheckInTrip).toHaveBeenCalledWith("trip-1"));
    expect(mockScanner).toHaveBeenCalled();
  });

  it("não cria callback para tipo desconhecido e aceita parâmetros escalares", async () => {
    mockParams.mockReturnValue({
      expectedTripId: "trip-2",
      expectedType: "other",
      title: "Leitor",
    });
    const view = await render(<QrCodeScanPage />);
    expect(view.getByText("Leitor")).toBeTruthy();
    expect(view.queryByText("scan")).toBeNull();
  });
});
