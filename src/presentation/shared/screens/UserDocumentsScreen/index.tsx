import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { UploadFileEntity } from "@/core/entity/uploadFileEntity";
import { getErrorMessage } from "@/errors/getErrorMessage";
import { useUser } from "@/hooks/useUser";
import { useUserDocuments } from "@/hooks/useUserDocuments";
import { UserDocumentCard } from "@/presentation/shared/components/molecules/userDocumentCard";
import { useUploadFilePicker } from "@/presentation/shared/hooks/useUploadFilePicker";
import { colors } from "@/presentation/shared/styles/colors";
import { TAB_SCREEN_SCROLL_BOTTOM_PADDING } from "@/presentation/shared/styles/layout";

function UserDocumentsScreen() {
  const { user, isLoading: isUserLoading, error: userError, loadUser } = useUser();
  const role = user?.role ?? null;
  const { document, error, isLoading, isUploading, loadDocuments, uploadDocument, uploadError } =
    useUserDocuments(role);
  const { pickDocument } = useUploadFilePicker();
  const lastFile = useRef<UploadFileEntity | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [documentActionError, setDocumentActionError] = useState<string | null>(null);
  const documentKind = role === "DRIVER" ? "CNH" : "ENROLLMENT_CERTIFICATE";

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  useFocusEffect(
    useCallback(() => {
      if (role) {
        void loadDocuments();
      }
    }, [loadDocuments, role]),
  );

  const handleUpload = useCallback(async () => {
    setSelectionError(null);
    lastFile.current = null;

    try {
      const selectedFile = await pickDocument();

      if (!selectedFile) {
        return;
      }

      lastFile.current = selectedFile;
      await uploadDocument(selectedFile);
    } catch (cause: unknown) {
      setSelectionError(getErrorMessage(cause, "Não foi possível selecionar o documento."));
    }
  }, [pickDocument, uploadDocument]);

  const handleRetryUpload = useCallback(async () => {
    setSelectionError(null);

    if (lastFile.current) {
      await uploadDocument(lastFile.current);
      return;
    }

    await handleUpload();
  }, [handleUpload, uploadDocument]);

  const handleRefresh = useCallback(() => {
    void Promise.all([loadUser(), loadDocuments()]);
  }, [loadDocuments, loadUser]);

  const handleOpenDocument = useCallback(async () => {
    if (!document?.url) {
      return;
    }

    setDocumentActionError(null);

    try {
      const canOpen = await Linking.canOpenURL(document.url);

      if (!canOpen) {
        setDocumentActionError("Não foi possível abrir este documento.");
        return;
      }

      await Linking.openURL(document.url);
    } catch {
      setDocumentActionError("Não foi possível abrir este documento.");
    }
  }, [document?.url]);

  const handleBackToProfile = useCallback(() => {
    if (role === "DRIVER") {
      router.navigate("/(private)/driver/profile");
      return;
    }

    router.navigate("/(private)/students/profile");
  }, [role]);

  if (isUserLoading || (isLoading && !document)) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#F7FBFC]" edges={["top"]}>
        <ActivityIndicator size="large" color={colors.primaryGlow} />
        <Text className="mt-4 text-[#5E6A7A]">Carregando seus documentos...</Text>
      </SafeAreaView>
    );
  }

  if (userError || error || !user) {
    return (
      <SafeAreaView
        className="flex-1 items-center justify-center bg-[#F7FBFC] px-6"
        edges={["top"]}
      >
        <MaterialIcons name="error-outline" size={38} color={colors.stateError} />
        <Text className="mt-4 text-center font-bold text-[#051223] text-xl">
          Não foi possível carregar seus documentos
        </Text>
        <Text className="mt-2 text-center text-[#5E6A7A]">
          {userError ?? error ?? "Sua conta não está disponível."}
        </Text>
        <Pressable
          accessibilityRole="button"
          className="mt-6 rounded-full bg-[#0D6BEE] px-6 py-3 active:opacity-85"
          onPress={handleRefresh}
        >
          <Text className="font-semibold text-white">Tentar novamente</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F7FBFC]" edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_SCREEN_SCROLL_BOTTOM_PADDING }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#102A72", colors.primary, "#0476F8"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="mb-6 gap-6 rounded-[28px] p-5 pb-8"
        >
          <View className="flex-row items-center gap-4">
            <TouchableOpacity
              accessibilityLabel="Voltar para o perfil"
              accessibilityRole="button"
              activeOpacity={0.8}
              className="h-11 w-11 items-center justify-center rounded-full bg-white/15"
              onPress={handleBackToProfile}
            >
              <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <View className="flex-1">
              <Text className="font-bold text-2xl text-white">Meus documentos</Text>
              <Text className="mt-1 text-blue-100">
                Envie e acompanhe a validação dos seus documentos.
              </Text>
            </View>
          </View>

          <View className="mt-5 flex-row items-center rounded-2xl bg-white/15 px-4 py-3">
            <MaterialIcons name="verified-user" size={20} color="#FFFFFF" />
            <Text className="ml-3 flex-1 font-semibold text-sm text-white">
              O arquivo deve estar legível e em formato PDF para validação.
            </Text>
          </View>
        </LinearGradient>

        <View className="px-4">
          {documentActionError ? (
            <View className="mb-3 rounded-2xl bg-[#FEF2F2] px-3 py-3">
              <Text className="text-[#991B1B] text-sm">{documentActionError}</Text>
            </View>
          ) : null}

          <UserDocumentCard
            document={document}
            isUploading={isUploading}
            kind={documentKind}
            onUpload={uploadError || selectionError ? handleRetryUpload : handleUpload}
            onOpenDocument={handleOpenDocument}
            uploadError={uploadError ?? selectionError}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default UserDocumentsScreen;
