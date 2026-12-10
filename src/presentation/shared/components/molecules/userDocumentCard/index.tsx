import { MaterialIcons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { DocumentKind, UserDocumentEntity } from "@/core/entity/userDocumentEntity";
import { DocumentStatusBadge } from "@/presentation/shared/components/molecules/documentStatusBadge";
import { colors } from "@/presentation/shared/styles/colors";

interface UserDocumentCardProps {
  document: UserDocumentEntity | null;
  kind: DocumentKind;
  isUploading: boolean;
  uploadError: string | null;
  onUpload: () => void;
  onOpenDocument: () => void;
}

const documentCopy = {
  CNH: {
    description: "Envie sua Carteira Nacional de Habilitação em PDF para validação.",
    icon: "badge" as const,
    title: "Carteira de habilitação",
  },
  ENROLLMENT_CERTIFICATE: {
    description: "Envie seu certificado de matrícula em PDF para validação.",
    icon: "school" as const,
    title: "Certificado de matrícula",
  },
};

function UserDocumentCard({
  document,
  kind,
  isUploading,
  uploadError,
  onUpload,
  onOpenDocument,
}: UserDocumentCardProps) {
  const copy = documentCopy[kind];
  const actionLabel = document ? "Substituir documento" : "Enviar documento";

  return (
    <View
      accessible
      accessibilityLabel={`${copy.title}. ${document ? document.validationStatus : "Pendente"}.`}
      className="rounded-[28px] border border-[#E5EAF0] bg-white p-5 shadow-sm shadow-blue-100"
    >
      <View className="flex-row items-start">
        <View className="mr-3 h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3FF]">
          <MaterialIcons name={copy.icon} size={25} color={colors.primaryGlow} />
        </View>

        <View className="flex-1">
          <Text className="font-bold text-[#051223] text-lg">{copy.title}</Text>
          <Text className="mt-1 text-[#5E6A7A] text-sm leading-5">{copy.description}</Text>
        </View>
      </View>

      {document ? (
        <View className="mt-5">
          <DocumentStatusBadge status={document.validationStatus} />
          <Text className="mt-2 text-[#5E6A7A] text-sm" numberOfLines={1}>
            Arquivo: {document.originalFilename}
          </Text>
          <Pressable
            accessibilityLabel={`Abrir ${copy.title}`}
            accessibilityRole="button"
            className="mt-3 flex-row items-center self-start rounded-full bg-[#EAF3FF] px-4 py-2 active:opacity-80"
            onPress={onOpenDocument}
          >
            <MaterialIcons name="open-in-new" size={16} color={colors.primaryGlow} />
            <Text className="ml-2 font-semibold text-[#17458F] text-sm">Abrir documento</Text>
          </Pressable>
          {document.validationStatus === "ANALYSIS" && (
            <Text className="mt-2 text-[#92400E] text-sm">
              A validação pode levar alguns instantes. Você poderá acompanhar o status aqui.
            </Text>
          )}
          {document.validationStatus === "REJECTED" && (
            <Text className="mt-2 text-[#991B1B] text-sm">
              O documento foi rejeitado. Envie um novo arquivo PDF para tentar novamente.
            </Text>
          )}
        </View>
      ) : (
        <View className="mt-5 flex-row items-center rounded-2xl bg-[#FFF7E6] px-3 py-3">
          <MaterialIcons name="upload-file" size={20} color={colors.accentGlow} />
          <Text className="ml-2 flex-1 text-[#92400E] text-sm">
            Nenhum documento enviado ainda.
          </Text>
        </View>
      )}

      {uploadError ? (
        <View className="mt-3 rounded-2xl bg-[#FEF2F2] px-3 py-3">
          <Text className="font-semibold text-[#991B1B] text-sm">Falha no envio</Text>
          <Text className="mt-1 text-[#7F1D1D] text-sm">{uploadError}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: isUploading, disabled: isUploading }}
        className="mt-5 min-h-12 flex-row items-center justify-center rounded-2xl bg-[#0D6BEE] px-4 active:opacity-85 disabled:opacity-60"
        disabled={isUploading}
        onPress={onUpload}
      >
        {isUploading ? <ActivityIndicator color="#FFFFFF" /> : null}
        <Text className="ml-2 font-semibold text-white text-sm">
          {isUploading ? "Enviando..." : actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

export { UserDocumentCard };
