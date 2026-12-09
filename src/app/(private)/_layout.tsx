import { router, Stack, usePathname } from "expo-router";
import { useEffect } from "react";
import { documentEligibilityRouteGuardEnabled } from "@/config/featureFlags";
import { DocumentEligibilityProvider } from "@/context/provider/documentEligibilityProvider";
import { useDocumentEligibility } from "@/hooks/useDocumentEligibility";

const documentsRoute = "/(private)/documents";

function PrivateRouteGuard() {
  const pathname = usePathname();
  const { user, isEligible, isLoading, error } = useDocumentEligibility();
  const isDocumentsRoute = pathname.includes("/documents");
  const isProfileRoute = pathname.includes("/profile");
  const isPrivateIndex = pathname === "/" || pathname === "/(private)";

  useEffect(() => {
    if (
      !documentEligibilityRouteGuardEnabled ||
      isLoading ||
      error ||
      !user ||
      isPrivateIndex ||
      isDocumentsRoute ||
      isProfileRoute
    ) {
      return;
    }

    if (!isEligible) {
      router.replace(documentsRoute);
    }
  }, [error, isDocumentsRoute, isEligible, isLoading, isPrivateIndex, isProfileRoute, user]);

  return null;
}

function PrivateLayout() {
  return (
    <DocumentEligibilityProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="documents" options={{ animation: "none" }} />
        <Stack.Screen name="map-demo" options={{ animation: "slide_from_right" }} />
      </Stack>
      <PrivateRouteGuard />
    </DocumentEligibilityProvider>
  );
}

export default PrivateLayout;
