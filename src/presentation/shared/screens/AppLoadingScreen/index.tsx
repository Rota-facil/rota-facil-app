import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import EasyRouteLogo from "@/presentation/shared/components/atoms/logo";
import { colors } from "@/presentation/shared/styles/colors";

function AppLoadingScreen() {
  return (
    <View accessibilityLabel="Carregando o Rota Fácil" className="flex-1 bg-[#0D6BEE]">
      <StatusBar style="light" />

      <SafeAreaView className="flex-1 bg-transparent" edges={["top", "right", "bottom", "left"]}>
        <View className="flex-1 items-center justify-center px-6">
          <View className="items-center">
            <View className="rounded-[28px] bg-white/95 p-5 shadow-lg shadow-blue-950">
              <EasyRouteLogo />
            </View>

            <Text className="mt-6 font-bold text-3xl text-white">Rota Fácil</Text>
            <Text className="mt-2 text-center text-base text-blue-100">
              Preparando sua experiência de transporte escolar
            </Text>

            <ActivityIndicator
              accessibilityLabel="Carregando dados da sessão"
              className="mt-8"
              color={colors.accent}
              size="large"
            />
            <Text className="mt-3 text-sm text-blue-100">Carregando seus dados...</Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

export default AppLoadingScreen;
