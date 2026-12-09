import { type Href, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { AuthService } from "@/core/service/authService";
import {
  buildGoogleOAuthCallbackUrl,
  type GoogleLoginResult,
} from "@/core/service/googleOAuthService";
import { getErrorMessage } from "@/errors/getErrorMessage";
import { handleError } from "@/errors/handleError";
import { useSessionActions } from "@/hooks/useSessionActions";
import { colors } from "@/presentation/shared/styles/colors";

const privateRoute = "/(private)" as Href;
const googleCompleteLoginRoute = "/(auth)/complete-login" as const;

function getTokenParam(value: string | string[] | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const token = value.trim();

  return token.length > 0 ? token : null;
}

function GoogleOAuthCallbackPage() {
  const { token: tokenParam } = useLocalSearchParams<{ token?: string | string[] }>();
  const { applySession } = useSessionActions();
  const hasProcessedCallback = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = getTokenParam(tokenParam);

    if (!token) {
      setErrorMessage("O retorno do login Google não informou um token válido.");
      return;
    }

    if (hasProcessedCallback.current) {
      return;
    }

    hasProcessedCallback.current = true;

    void processCallback(token);

    async function processCallback(callbackToken: string): Promise<void> {
      try {
        const result: GoogleLoginResult = await AuthService.google(
          buildGoogleOAuthCallbackUrl(callbackToken),
        );

        if (result.type === "authenticated") {
          applySession(result.accessToken, false);
          router.replace(privateRoute);
          return;
        }

        if (result.type === "registrationRequired") {
          const params = new URLSearchParams({ pendingToken: result.pendingToken });
          router.replace(`${googleCompleteLoginRoute}?${params.toString()}` as Href);
          return;
        }

        setErrorMessage("O login Google foi cancelado.");
      } catch (error: unknown) {
        setErrorMessage(getErrorMessage(error, "Não foi possível concluir o login Google."));
        handleError(error);
      }
    }
  }, [applySession, tokenParam]);

  return (
    <View className="flex-1 items-center justify-center bg-[#F7FBFC] px-6">
      {errorMessage ? (
        <>
          <Text className="text-center font-bold text-[#051223] text-xl">
            Não foi possível concluir o login
          </Text>
          <Text className="mt-3 text-center text-[#5E6A7A]">{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar para o login"
            onPress={() => router.replace("/(auth)/login")}
            className="mt-6 rounded-full bg-[#0D6BEE] px-6 py-3"
          >
            <Text className="font-semibold text-white">Voltar ao login</Text>
          </Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color={colors.primaryGlow} />
          <Text className="mt-4 text-[#5E6A7A]">Concluindo login Google...</Text>
        </>
      )}
    </View>
  );
}

export default GoogleOAuthCallbackPage;
