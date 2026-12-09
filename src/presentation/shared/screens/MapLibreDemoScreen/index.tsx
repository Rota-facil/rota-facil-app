import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MapLibreDemoMap } from "@/presentation/shared/components/organisms/mapLibreDemoMap";
import { colors } from "@/presentation/shared/styles/colors";

function MapLibreDemoScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-[#DDE8F3]" edges={["top"]}>
      <View className="flex-1">
        <MapLibreDemoMap />
        <View className="absolute top-4 left-5 right-5">
          <View className="flex-row items-start justify-between">
            <View className="max-w-[78%] rounded-2xl bg-white/95 px-4 py-3 shadow-sm shadow-slate-500">
              <Text className="font-bold text-[#051223]">Demo do mapa</Text>
              <Text className="mt-1 text-[#5E6A7A] text-xs">
                Rota e marcadores mockados para validar o MapLibre em produção.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar para a Home"
              onPress={() => router.back()}
              className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm shadow-slate-500"
            >
              <MaterialIcons name="arrow-back" size={22} color={colors.foreground} />
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default MapLibreDemoScreen;
