import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { getErrorMessage } from "@/errors/getErrorMessage";
import { useAuth } from "@/hooks/useAuth";
import { useDriver } from "@/hooks/useDriver";
import { useProfileImage } from "@/hooks/useProfileImage";
import { useUser } from "@/hooks/useUser";
import { DestructiveConfirmation } from "@/presentation/shared/components/molecules/destructiveConfirmation";
import { ProfileActionItem } from "@/presentation/shared/components/molecules/profileActionItem";
import { ProfileTemplate } from "@/presentation/shared/components/templates/profileTemplate";
import { useUploadFilePicker } from "@/presentation/shared/hooks/useUploadFilePicker";
import { formatCpf } from "@/presentation/shared/utils/cpf";

const deleteConfirmationText = "excluir minha conta";

function DriverProfileScreen() {
  const { logout, isLoading: isLoggingOut } = useAuth();
  const { driver, isLoading, error, loadDriver } = useDriver();
  const { error: accountError, deleteAccount } = useUser();
  const {
    image,
    error: profileImageLoadError,
    isUploading: isProfileImageUploading,
    loadImage,
    uploadError: profileImageError,
    uploadImage,
  } = useProfileImage();
  const { pickProfileImage } = useUploadFilePicker();
  const [isDeleteConfirmationVisible, setDeleteConfirmationVisible] = useState(false);
  const [isDeletingAccount, setDeletingAccount] = useState(false);
  const [profileImageSelectionError, setProfileImageSelectionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadDriver();
      void loadImage();
    }, [loadDriver, loadImage]),
  );

  const handleChangeProfileImage = useCallback(async () => {
    setProfileImageSelectionError(null);

    try {
      const selectedFile = await pickProfileImage();

      if (!selectedFile) return;

      await uploadImage(selectedFile);
    } catch (cause: unknown) {
      setProfileImageSelectionError(getErrorMessage(cause, "Não foi possível selecionar a foto."));
    }
  }, [pickProfileImage, uploadImage]);

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);

    const wasDeleted = await deleteAccount();

    setDeletingAccount(false);

    if (wasDeleted) {
      setDeleteConfirmationVisible(false);
      router.replace("/(auth)/login");
    }
  };

  return (
    <>
      <ProfileTemplate
        roleLabel="Motorista"
        name={driver?.name ?? ""}
        email={driver?.email ?? ""}
        organization={driver?.prefecture.name}
        loading={isLoading && !driver}
        error={!driver ? error : null}
        emptyMessage={
          !isLoading && !driver ? "Nenhum dado de motorista foi encontrado." : undefined
        }
        footer="Rota Fácil · Motorista"
        profileImageUrl={image?.url}
        onChangeProfileImage={() => void handleChangeProfileImage()}
        isUploadingProfileImage={isProfileImageUploading}
        profileImageError={profileImageSelectionError ?? profileImageError ?? profileImageLoadError}
        onProfileImageError={() => void loadImage()}
        metrics={
          driver
            ? [
                {
                  label: "avaliação",
                  value: String(driver.score),
                  icon: "star-outline",
                },
                {
                  label: "concluídas",
                  value: String(driver.completedTrips),
                  icon: "event",
                },
                {
                  label: "total",
                  value: String(driver.trips),
                  icon: "route",
                },
                {
                  label: "status",
                  value: driver.status === "ON_ROUTE" ? "Em rota" : "Disponível",
                  icon: "verified-user",
                },
              ]
            : []
        }
        infoItems={
          driver
            ? [
                {
                  label: "CPF",
                  value: formatCpf(driver.cpf),
                  icon: "badge",
                },
                {
                  label: "Prefeitura",
                  value: driver.prefecture.name,
                  icon: "account-balance",
                },
                {
                  label: "Ônibus",
                  value: driver.bus?.plate ?? "Não associado",
                  icon: "directions-bus",
                },
              ]
            : []
        }
        actionGroups={[
          {
            title: "Conta",
            children: (
              <>
                <ProfileActionItem
                  title="Meu ônibus"
                  subtitle="Consulte o veículo associado ao seu perfil"
                  icon="directions-bus"
                  onPress={() => router.navigate("/(private)/driver/profile/bus")}
                />
                <ProfileActionItem
                  title="Documentos"
                  subtitle="Envie e acompanhe a validação dos seus documentos"
                  icon="description"
                  onPress={() => router.push("/(private)/documents")}
                />
                <ProfileActionItem
                  title="Sair da conta"
                  subtitle="Encerrar a sessão neste dispositivo"
                  icon="logout"
                  disabled={isLoggingOut}
                  destructive
                  onPress={logout}
                />
                <ProfileActionItem
                  title="Excluir conta"
                  subtitle="Remover sua conta permanentemente"
                  icon="delete-outline"
                  destructive
                  onPress={() => setDeleteConfirmationVisible(true)}
                />
              </>
            ),
          },
        ]}
      />

      <DestructiveConfirmation
        visible={isDeleteConfirmationVisible}
        title="Excluir conta"
        description="A exclusão da conta remove seu acesso ao Rota Fácil. Esta ação só deve ser executada quando você tiver certeza."
        confirmationText={deleteConfirmationText}
        actionLabel="Excluir conta"
        loading={isDeletingAccount}
        error={accountError}
        onCancel={() => setDeleteConfirmationVisible(false)}
        onConfirm={handleDeleteAccount}
      />
    </>
  );
}

export default DriverProfileScreen;
