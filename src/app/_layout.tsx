import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "./global.css";
import { SessionProvider } from "@/context/provider/sessionProvider";
import "@/core/service/locationTrackingTask";

const Layout: React.FC = () => {
  return (
    <SessionProvider>
      <SafeAreaProvider>
        <Stack
          screenOptions={{
            animation: "none",
            headerShown: false,
          }}
        >
          <Stack.Screen name="index" />
        </Stack>
      </SafeAreaProvider>
    </SessionProvider>
  );
};

export default Layout;
