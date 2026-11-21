import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { MediaProvider } from "./src/context/MediaContext";
import AppNavigator from "./src/navigation/AppNavigator";

SplashScreen.preventAutoHideAsync().catch((error) => {
  console.warn("Could not keep the CampusMate splash screen visible:", error);
});

export default function App() {
  return (
    <SafeAreaProvider>
      <MediaProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </MediaProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const { isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return undefined;
    const frame = requestAnimationFrame(() => {
      SplashScreen.hideAsync().catch((error) => {
        console.warn("Could not hide the CampusMate splash screen:", error);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [isLoading]);

  return (
    <>
      <StatusBar style="dark" />
      <AppNavigator />
    </>
  );
}
