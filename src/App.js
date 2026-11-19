import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { MediaProvider } from "./context/MediaContext";
import AppNavigator from "./navigation/AppNavigator";

SplashScreen.preventAutoHideAsync().catch((error) => {
  console.warn("Could not keep the Learnova splash screen visible:", error);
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
        console.warn("Could not hide the Learnova splash screen:", error);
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
