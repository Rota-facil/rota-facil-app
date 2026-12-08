import { type Href, Redirect } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { documentEligibilityRouteGuardEnabled } from "@/config/featureFlags";
import { useDocumentEligibility } from "@/hooks/useDocumentEligibility";
import { colors } from "@/presentation/shared/styles/colors";

const driverHomeRoute = "/(private)/driver/home" as Href;
const studentHomeRoute = "/(private)/students/home" as Href;

function PrivateIndex() {
  const { user, isEligible, isLoading, error, loadEligibility } = useDocumentEligibility();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F7FBFC]">
        <ActivityIndicator size="large" color={colors.primaryGlow} />
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F7FBFC] px-6">
        <Text className="text-center text-[#5E6A7A]">{error}</Text>
        <Text className="mt-4 font-semibold text-[#0D6BEE]" onPress={() => void loadEligibility()}>
          Tentar novamente
        </Text>
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/login" />;

  if (documentEligibilityRouteGuardEnabled && !isEligible) {
    return <Redirect href="/(private)/documents" />;
  }

  if (user.role === "DRIVER") {
    return <Redirect href={driverHomeRoute} />;
  }

  return <Redirect href={studentHomeRoute} />;
}

export default PrivateIndex;
