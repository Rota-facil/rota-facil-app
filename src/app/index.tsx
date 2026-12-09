import { type Href, Redirect } from "expo-router";
import { useSession } from "@/hooks/useSession";
import AppLoadingScreen from "../presentation/shared/screens/AppLoadingScreen";
import OnboardingScreen from "../presentation/shared/screens/OverviewScreen";

const privateRoute = "/(private)" as Href;

const home: React.FC = () => {
  const { loading, session, firstAccess } = useSession();

  if (loading) {
    return <AppLoadingScreen />;
  }

  if (session) {
    return <Redirect href={privateRoute} />;
  }

  if (!firstAccess) {
    return <Redirect href="/(auth)/login" />;
  }

  return <OnboardingScreen />;
};

export default home;
