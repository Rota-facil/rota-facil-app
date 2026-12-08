import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import type { DocumentValidationStatus } from "@/core/entity/userDocumentEntity";
import { colors } from "@/presentation/shared/styles/colors";

interface DocumentStatusBadgeProps {
  status: DocumentValidationStatus;
}

const statusContent = {
  APPROVED: { color: colors.stateSuccess, icon: "check-circle" as const, label: "Aprovado" },
  ANALYSIS: { color: colors.stateWarning, icon: "hourglass-top" as const, label: "Em análise" },
  REJECTED: { color: colors.stateError, icon: "error" as const, label: "Rejeitado" },
};

function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  const content = statusContent[status];

  return (
    <View className="flex-row items-center self-start rounded-full bg-[#F8FAFC] px-3 py-1.5">
      <MaterialIcons name={content.icon} size={15} color={content.color} />
      <Text className="ml-1.5 font-semibold text-xs" style={{ color: content.color }}>
        {content.label}
      </Text>
    </View>
  );
}

export { DocumentStatusBadge };
