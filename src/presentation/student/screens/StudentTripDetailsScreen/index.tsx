import { MaterialIcons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { FlatList, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { QR_CODE_TYPES } from "@/core/entity/qrCodeEntity";
import type {
  SimpleTripUserEntity,
  TripEntity,
  TripLocationEntity,
} from "@/core/entity/tripEntity";
import { useDocumentEligibility } from "@/hooks/useDocumentEligibility";
import { useDriverTrips } from "@/hooks/useDriverTrips";
import { useTrips } from "@/hooks/useTrips";
import { useUser } from "@/hooks/useUser";
import { SystemButton } from "@/presentation/shared/components/atoms/systemButton";
import {
  type TripDetailsTab,
  TripDetailsTemplate,
} from "@/presentation/shared/components/templates/tripDetailsTemplate";
import { getTripDetailsPermissions } from "@/presentation/shared/components/templates/tripDetailsTemplate/utils";
import { useKeyboardHeight } from "@/presentation/shared/hooks/useKeyboardVisible";
import { colors } from "@/presentation/shared/styles/colors";
import { MODAL_BOTTOM_SAFE_PADDING } from "@/presentation/shared/styles/layout";
import {
  type EvaluateTripDriverFormSchema,
  evaluateTripDriverSchema,
  type JoinTripFormSchema,
  joinTripSchema,
} from "@/presentation/student/schemas/tripDetailsSchema";

interface StudentTripDetailsScreenProps {
  readonly tripId: string;
}

interface LocationSelectProps {
  readonly error?: string;
  readonly label: string;
  readonly locations: TripLocationEntity[];
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
  readonly value: string;
}

function StudentActions({
  canCheckIn,
  canEvaluateDriver,
  canJoinTrip,
  canLeaveTrip,
  isLoading,
  onCheckIn,
  onEvaluateDriver,
  onJoinTrip,
  onLeaveTrip,
}: {
  readonly canCheckIn: boolean;
  readonly canEvaluateDriver: boolean;
  readonly canJoinTrip: boolean;
  readonly canLeaveTrip: boolean;
  readonly isLoading: boolean;
  readonly onCheckIn: () => void;
  readonly onEvaluateDriver: () => void;
  readonly onJoinTrip: () => void;
  readonly onLeaveTrip: () => void;
}) {
  if (!canCheckIn && !canEvaluateDriver && !canJoinTrip && !canLeaveTrip) {
    return null;
  }

  return (
    <View className="gap-3 rounded-[28px] bg-white p-5 shadow-sm shadow-blue-100">
      <Text className="text-[11px] font-bold uppercase text-[#64748B]">Ações do aluno</Text>

      {canJoinTrip ? (
        <SystemButton
          title="Entrar na viagem"
          iconLeft="person-add"
          variant="primary"
          loading={isLoading}
          onPress={onJoinTrip}
        />
      ) : null}

      {canCheckIn ? (
        <SystemButton
          title="Fazer check-in"
          iconLeft="qr-code-scanner"
          variant="primary"
          disabled={isLoading}
          onPress={onCheckIn}
        />
      ) : null}

      {canEvaluateDriver ? (
        <SystemButton
          title="Avaliar motorista"
          iconLeft="star"
          variant="warning"
          disabled={isLoading}
          onPress={onEvaluateDriver}
        />
      ) : null}

      {canLeaveTrip ? (
        <SystemButton
          title="Cancelar participação"
          iconLeft="logout"
          variant="danger"
          disabled={isLoading}
          onPress={onLeaveTrip}
        />
      ) : null}
    </View>
  );
}

function EvaluateDriverModal({
  driverName,
  error,
  loading,
  onClose,
  onSubmit,
  visible,
}: {
  readonly driverName: string;
  readonly error: string | null;
  readonly loading: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (values: EvaluateTripDriverFormSchema) => void;
  readonly visible: boolean;
}) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const isKeyboardVisible = keyboardHeight > 0;
  const [focusedField, setFocusedField] = useState<"feedback" | null>(null);
  const form = useForm<EvaluateTripDriverFormSchema>({
    resolver: zodResolver(evaluateTripDriverSchema),
    defaultValues: {
      feedback: "",
      note: 0,
    },
  });

  useEffect(() => {
    if (!visible) {
      form.reset({ feedback: "", note: 0 });
    }
  }, [form, visible]);

  const note = form.watch("note");
  const bottomPadding = isKeyboardVisible
    ? Math.max(insets.bottom, MODAL_BOTTOM_SAFE_PADDING)
    : MODAL_BOTTOM_SAFE_PADDING;
  const bottomOffset = isKeyboardVisible ? keyboardHeight : 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/45">
        <Pressable className="flex-1" disabled={loading} onPress={onClose} />

        <View
          className="max-h-[92%] rounded-t-[28px] bg-white px-6 pt-5"
          style={{ marginBottom: bottomOffset, paddingBottom: bottomPadding }}
        >
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View className="mb-5 flex-row items-start justify-between">
              <View className="mr-4 flex-1">
                <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-[#FFF4DA]">
                  <MaterialIcons name="star" size={28} color={colors.accentGlow} />
                </View>
                <Text className="font-bold text-xl text-[#051223]">Avaliar motorista</Text>
                <Text className="mt-2 font-semibold text-[#051223]">{driverName}</Text>
                <Text className="mt-0.5 text-sm text-[#5E6A7A]">
                  Conte como foi sua experiência nesta viagem.
                </Text>
              </View>

              <Pressable
                disabled={loading}
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9]"
              >
                <MaterialIcons name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>

            <Controller
              control={form.control}
              name="note"
              render={({ fieldState }) => (
                <View>
                  <Text className="mb-2 text-sm font-semibold text-[#5E6A7A]">
                    EXPERIÊNCIA COM O MOTORISTA
                  </Text>
                  <View className="flex-row gap-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Pressable
                        key={value}
                        accessibilityRole="button"
                        accessibilityLabel={`Selecionar nota ${value}`}
                        disabled={loading}
                        onPress={() => form.setValue("note", value, { shouldValidate: true })}
                        className="h-11 w-11 items-center justify-center rounded-full bg-[#F8FAFC]"
                      >
                        <MaterialIcons
                          name={value <= note ? "star" : "star-border"}
                          size={28}
                          color={value <= note ? colors.accentGlow : colors.muted}
                        />
                      </Pressable>
                    ))}
                  </View>
                  {fieldState.error ? (
                    <Text className="mt-2 text-sm text-[#DC2626]">{fieldState.error.message}</Text>
                  ) : null}
                </View>
              )}
            />

            <Controller
              control={form.control}
              name="feedback"
              render={({ field, fieldState }) => (
                <View className="mt-4">
                  <Text className="mb-2 text-sm font-semibold text-[#5E6A7A]">
                    Comentário (opcional)
                  </Text>
                  <TextInput
                    editable={!loading}
                    value={field.value}
                    onBlur={() => {
                      field.onBlur();
                      setFocusedField(null);
                    }}
                    onFocus={() => setFocusedField("feedback")}
                    onChangeText={field.onChange}
                    multiline
                    textAlignVertical="top"
                    maxLength={600}
                    placeholder="Registre uma observação sobre a condução da viagem."
                    className="min-h-24 rounded-2xl border px-4 py-3 text-[#051223]"
                    style={{
                      backgroundColor: focusedField === "feedback" ? "#FFF7E8" : "#FFFFFF",
                      borderColor: focusedField === "feedback" ? colors.accentGlow : colors.border,
                    }}
                  />
                  {fieldState.error ? (
                    <Text className="mt-2 text-sm text-[#DC2626]">{fieldState.error.message}</Text>
                  ) : null}
                </View>
              )}
            />

            {error ? <Text className="mt-3 text-sm text-[#DC2626]">{error}</Text> : null}

            <View className="mt-5">
              <SystemButton
                title="Enviar avaliação"
                iconLeft="star"
                variant="warning"
                loading={loading}
                onPress={form.handleSubmit(onSubmit)}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function LocationSelect({
  error,
  label,
  locations,
  onChange,
  placeholder,
  value,
}: LocationSelectProps) {
  const insets = useSafeAreaInsets();
  const [isOpen, setIsOpen] = useState(false);
  const selectedLocation = locations.find((location) => location.id === value);

  return (
    <View>
      <Text className="mb-2 text-sm font-semibold text-[#5E6A7A]">{label}</Text>

      <Pressable
        accessibilityRole="button"
        disabled={locations.length === 0}
        onPress={() => setIsOpen(true)}
        className="h-14 flex-row items-center rounded-2xl border border-[#E5EAF0] bg-white px-4"
      >
        <MaterialIcons name="place" size={20} color={colors.muted} />
        <Text
          className="ml-3 flex-1 text-base"
          style={{ color: selectedLocation ? colors.textDefault : colors.muted }}
          numberOfLines={1}
        >
          {selectedLocation?.name ?? placeholder}
        </Text>
        <MaterialIcons name="keyboard-arrow-down" size={22} color={colors.muted} />
      </Pressable>

      {error ? <Text className="mt-2 text-sm text-[#DC2626]">{error}</Text> : null}

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setIsOpen(false)}>
          <Pressable
            className="max-h-[72%] rounded-t-3xl bg-white px-5 pt-5"
            style={{ paddingBottom: Math.max(insets.bottom, MODAL_BOTTOM_SAFE_PADDING) }}
          >
            <View className="mb-4 flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="font-bold text-lg text-[#051223]">{label}</Text>
                <Text className="mt-1 text-sm text-[#5E6A7A]">Selecione uma opção da viagem.</Text>
              </View>

              <Pressable
                onPress={() => setIsOpen(false)}
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9]"
              >
                <MaterialIcons name="close" size={22} color={colors.muted} />
              </Pressable>
            </View>

            <FlatList
              data={locations}
              keyExtractor={(location) => location.id}
              ListEmptyComponent={
                <Text className="py-5 text-center text-[#5E6A7A]">Nenhuma opção disponível.</Text>
              }
              renderItem={({ item }) => {
                const isSelected = item.id === value;

                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.id);
                      setIsOpen(false);
                    }}
                    className="mb-3 min-h-16 flex-row items-center rounded-2xl border px-4 py-3"
                    style={{
                      borderColor: isSelected ? colors.primaryGlow : colors.border,
                      backgroundColor: isSelected ? "#EFF6FF" : colors.surface,
                    }}
                  >
                    <View
                      className="mr-3 h-10 w-10 items-center justify-center rounded-full"
                      style={{ backgroundColor: isSelected ? colors.primaryGlow : "#EEF2F7" }}
                    >
                      <MaterialIcons
                        name="place"
                        size={21}
                        color={isSelected ? "#FFFFFF" : colors.muted}
                      />
                    </View>

                    <Text
                      className="flex-1 font-semibold text-base text-[#051223]"
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>

                    <View
                      className="ml-3 h-8 w-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: isSelected ? colors.primaryGlow : "#F8FAFC" }}
                    >
                      <MaterialIcons
                        name={isSelected ? "check" : "chevron-right"}
                        size={20}
                        color={isSelected ? "#FFFFFF" : colors.muted}
                      />
                    </View>
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function JoinTripModal({
  boardPoints,
  error,
  institutions,
  loading,
  onClose,
  onSubmit,
  visible,
}: {
  readonly boardPoints: TripLocationEntity[];
  readonly error: string | null;
  readonly institutions: TripLocationEntity[];
  readonly loading: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (values: JoinTripFormSchema) => void;
  readonly visible: boolean;
}) {
  const insets = useSafeAreaInsets();
  const form = useForm<JoinTripFormSchema>({
    resolver: zodResolver(joinTripSchema),
    defaultValues: {
      boardPointId: "",
      institutionId: "",
    },
  });

  useEffect(() => {
    if (!visible) {
      form.reset({ boardPointId: "", institutionId: "" });
    }
  }, [form, visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/45">
        <Pressable className="flex-1" disabled={loading} onPress={onClose} />

        <View
          className="rounded-t-[28px] bg-white px-6 pt-5"
          style={{ paddingBottom: Math.max(insets.bottom, MODAL_BOTTOM_SAFE_PADDING) }}
        >
          <View className="mb-5 flex-row items-start justify-between">
            <View className="mr-4 flex-1">
              <View className="mb-4 h-12 w-12 items-center justify-center rounded-full bg-[#EAF3FF]">
                <MaterialIcons name="person-add" size={26} color={colors.primaryGlow} />
              </View>
              <Text className="font-bold text-xl text-[#051223]">Entrar na viagem</Text>
              <Text className="mt-2 text-sm text-[#5E6A7A] leading-5">
                Selecione o ponto de embarque e a instituição de destino.
              </Text>
            </View>

            <Pressable
              disabled={loading}
              onPress={onClose}
              className="h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9]"
            >
              <MaterialIcons name="close" size={22} color={colors.muted} />
            </Pressable>
          </View>

          <View className="gap-4">
            <Controller
              control={form.control}
              name="boardPointId"
              render={({ field, fieldState }) => (
                <LocationSelect
                  label="PONTO DE EMBARQUE"
                  placeholder="Selecione o ponto"
                  locations={boardPoints}
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />

            <Controller
              control={form.control}
              name="institutionId"
              render={({ field, fieldState }) => (
                <LocationSelect
                  label="INSTITUIÇÃO"
                  placeholder="Selecione a instituição"
                  locations={institutions}
                  value={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </View>

          {error ? <Text className="mt-3 text-sm text-[#DC2626]">{error}</Text> : null}

          <View className="mt-5">
            <SystemButton
              title="Finalizar entrada"
              iconLeft="check"
              loading={loading}
              onPress={form.handleSubmit(onSubmit)}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function StudentTripDetailsScreen({ tripId }: StudentTripDetailsScreenProps) {
  const { isEligible } = useDocumentEligibility();
  const {
    error: tripError,
    evaluateDriver,
    evaluateDriverError,
    exitTrip,
    isLoading: isTripLoading,
    joinTrip,
    loadMyTrips,
    loadTrip,
    trip,
  } = useTrips({ canPerformSensitiveActions: isEligible });
  const { isLoading: isStudentsLoading, loadTripStudents, students } = useDriverTrips();
  const { isLoading: isUserLoading, loadUser, user } = useUser();
  const [activeTab, setActiveTab] = useState<TripDetailsTab>("summary");
  const [isJoinModalVisible, setIsJoinModalVisible] = useState(false);
  const [isEvaluateDriverModalVisible, setIsEvaluateDriverModalVisible] = useState(false);
  const [hasLoadedDetails, setHasLoadedDetails] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [studentTrips, setStudentTrips] = useState<TripEntity[]>([]);

  const loadDetails = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      if (mode === "refresh") {
        setIsRefreshing(true);
      } else {
        setHasLoadedDetails(false);
      }

      try {
        const [, , , loadedStudentTrips] = await Promise.all([
          loadTrip(tripId),
          loadTripStudents(tripId),
          loadUser(),
          loadMyTrips(),
        ]);

        setStudentTrips(loadedStudentTrips ?? []);
      } finally {
        setHasLoadedDetails(true);
        setIsRefreshing(false);
      }
    },
    [loadMyTrips, loadTrip, loadTripStudents, loadUser, tripId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadDetails();
    }, [loadDetails]),
  );

  const studentTripUser = user
    ? students.find((student) => student.user.id === user.id)
    : undefined;
  const isStudentJoined =
    Boolean(studentTripUser) || studentTrips.some((studentTrip) => studentTrip.id === tripId);
  const displayStudents: SimpleTripUserEntity[] =
    students.length > 0 || !isStudentJoined || !user || !trip
      ? students
      : [
          {
            id: `current-user-${user.id}`,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
            },
            institutionName: trip.route.institutions[0]?.name ?? "Instituição não informada",
            boardPointName: trip.route.boardPoints[0]?.name ?? "Ponto de embarque não informado",
            presence: studentTripUser?.presence ?? "PENDING",
            score: user.score,
            going: true,
            returning: true,
          },
        ];
  const permissions =
    hasLoadedDetails && trip && user
      ? getTripDetailsPermissions({
          context: "student",
          isStudentJoined,
          studentPresence: studentTripUser?.presence ?? null,
          trip,
        })
      : null;
  const isLoading = (isTripLoading || isUserLoading || isStudentsLoading) && !trip;
  const isActionLoading = isTripLoading;

  const refreshAfterMutation = useCallback(async () => {
    const [, , loadedStudentTrips] = await Promise.all([
      loadTrip(tripId),
      loadTripStudents(tripId),
      loadMyTrips(),
    ]);

    setStudentTrips(loadedStudentTrips ?? []);
  }, [loadMyTrips, loadTrip, loadTripStudents, tripId]);

  const handleJoinTrip = useCallback(
    async (values: JoinTripFormSchema) => {
      const joinedTrip = await joinTrip(tripId, {
        boardPointId: values.boardPointId,
        going: true,
        institutionId: values.institutionId,
        returning: true,
      });

      if (joinedTrip) {
        setIsJoinModalVisible(false);
        await refreshAfterMutation();
      }
    },
    [joinTrip, refreshAfterMutation, tripId],
  );

  const handleLeaveTrip = useCallback(async () => {
    const didLeaveTrip = await exitTrip(tripId);

    if (didLeaveTrip) {
      await refreshAfterMutation();
    }
  }, [exitTrip, refreshAfterMutation, tripId]);

  const handleEvaluateDriver = useCallback(
    async (values: EvaluateTripDriverFormSchema) => {
      if (!trip) {
        return;
      }

      const evaluation = await evaluateDriver(trip.bus.driver.id, {
        feedback: values.feedback?.trim() ?? "",
        note: values.note,
      });

      if (evaluation) {
        setIsEvaluateDriverModalVisible(false);
      }
    },
    [evaluateDriver, trip],
  );

  const handleRefresh = useCallback(() => {
    void loadDetails("refresh");
  }, [loadDetails]);

  const handleRetry = useCallback(() => {
    void loadDetails();
  }, [loadDetails]);

  const handleCheckIn = useCallback(() => {
    router.push({
      pathname: "/(private)/qr-code/scan",
      params: {
        description: "Leia o QR Code apresentado pelo motorista para confirmar sua presença.",
        expectedTripId: tripId,
        expectedType: QR_CODE_TYPES.TRIP_CHECK_IN,
        successDescription: "Seu check-in foi registrado nesta viagem.",
        successTitle: "Check-in realizado",
        title: "Check-in da viagem",
      },
    });
  }, [tripId]);

  return (
    <>
      <TripDetailsTemplate
        trip={trip}
        students={displayStudents}
        context="student"
        activeTab={activeTab}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        error={tripError}
        onBack={() => router.back()}
        onRefresh={handleRefresh}
        onRetry={handleRetry}
        onTabChange={setActiveTab}
        roleActions={
          permissions ? (
            <StudentActions
              canCheckIn={permissions.canCheckIn}
              canEvaluateDriver={isStudentJoined && permissions.canRateDriver}
              canJoinTrip={!isStudentJoined && permissions.canJoinTrip}
              canLeaveTrip={isStudentJoined && permissions.canLeaveTrip}
              isLoading={isActionLoading}
              onCheckIn={handleCheckIn}
              onEvaluateDriver={() => setIsEvaluateDriverModalVisible(true)}
              onJoinTrip={() => setIsJoinModalVisible(true)}
              onLeaveTrip={handleLeaveTrip}
            />
          ) : null
        }
      />

      {trip ? (
        <JoinTripModal
          visible={isJoinModalVisible}
          boardPoints={trip.route.boardPoints}
          institutions={trip.route.institutions}
          loading={isActionLoading}
          error={tripError}
          onClose={() => setIsJoinModalVisible(false)}
          onSubmit={handleJoinTrip}
        />
      ) : null}

      {trip ? (
        <EvaluateDriverModal
          visible={isEvaluateDriverModalVisible}
          driverName={trip.bus.driver.name}
          loading={isActionLoading}
          error={evaluateDriverError}
          onClose={() => setIsEvaluateDriverModalVisible(false)}
          onSubmit={handleEvaluateDriver}
        />
      ) : null}
    </>
  );
}

export default StudentTripDetailsScreen;
