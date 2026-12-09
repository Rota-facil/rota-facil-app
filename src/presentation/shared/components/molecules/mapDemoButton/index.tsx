import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/presentation/shared/styles/colors";

interface MapDemoButtonProps {
  readonly onPress: () => void;
}

function MapDemoButton({ onPress }: MapDemoButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Abrir demonstração do mapa"
      onPress={onPress}
      className="mt-5 flex-row items-center rounded-2xl border border-blue-100 bg-white px-4 py-3 active:opacity-80"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF]">
        <MaterialIcons name="map" size={22} color={colors.primaryGlow} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="font-bold text-[#051223]">Abrir demo do mapa</Text>
        <Text className="mt-1 text-[#5E6A7A] text-xs">
          Teste a renderização do mapa dentro do app.
        </Text>
      </View>
      <MaterialIcons name="open-in-new" size={20} color={colors.primaryGlow} />
    </Pressable>
  );
}

export { MapDemoButton };
