import { useEffect, useRef } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { NavigationContainer, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import * as Notifications from "expo-notifications";
import { useAuth } from "../context/AuthContext";
import AuthStack from "./AuthStack";
import MainTabs from "./MainTabs";
import CameraScreen from "../features/camera/CameraScreen";
import LocationScreen from "../features/location/LocationScreen";
import ContactsScreen from "../features/contacts/ContactsScreen";
import ClipboardScreen from "../features/clipboard/ClipboardScreen";
import ShareScreen from "../features/sharing/ShareScreen";
import NotificationsScreen from "../features/notifications/NotificationsScreen";
import NetworkScreen from "../features/network/NetworkScreen";
import FileSystemScreen from "../features/files/FileSystemScreen";
import colors from "../theme/colors";

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { isLoading, user, hasCompletedOnboarding } = useAuth();
  const navigationRef = useNavigationContainerRef();
  const pendingNotification = useRef(null);

  function openNotification(response) {
    const destination = response?.notification?.request?.content?.data?.screen;
    if (!navigationRef.isReady()) {
      pendingNotification.current = response;
      return;
    }
    if (!navigationRef.getRootState()?.routeNames.includes("MainTabs")) return;
    navigationRef.navigate("MainTabs", {
      screen: destination === "Planner" ? "Planner" : "Tasks",
    });
  }

  useEffect(() => {
    if (Platform.OS === "web") return undefined;
    const subscription = Notifications.addNotificationResponseReceivedListener(openNotification);
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) openNotification(response);
    }).catch((error) => {
      console.warn("Could not read the last notification response:", error);
    });

    return () => subscription.remove();
  }, []);

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        if (pendingNotification.current) {
          openNotification(pendingNotification.current);
          pendingNotification.current = null;
        }
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {user ? (
          <>
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen name="Camera" component={CameraScreen} options={{ title: "Capture a note" }} />
            <Stack.Screen name="Location" component={LocationScreen} options={{ title: "Nearby resources" }} />
            <Stack.Screen name="Contacts" component={ContactsScreen} options={{ title: "Share with a classmate" }} />
            <Stack.Screen name="Clipboard" component={ClipboardScreen} options={{ title: "Clipboard" }} />
            <Stack.Screen name="Share" component={ShareScreen} options={{ title: "Share study material" }} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: "Reminders" }} />
            <Stack.Screen name="Network" component={NetworkScreen} options={{ title: "Connection" }} />
            <Stack.Screen name="FileSystem" component={FileSystemScreen} options={{ title: "Study documents" }} />
          </>
        ) : (
          <Stack.Screen
            name="Authentication"
            component={AuthStack}
            options={{ headerShown: false }}
            initialParams={{ showWelcome: !hasCompletedOnboarding }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
