import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { getNotificationsModule } from '../services/notificationsClient';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { FocusProvider, useFocus } from '../context/FocusContext';
import { NotificationProvider } from '../context/NotificationContext';
import LoadingOverlay from '../src/components/LoadingOverlay';

function InnerLayout() {
  const { isLoading, user } = useAuth();
  const { hydrated, activeSession, hasActiveSession } = useFocus();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || !hydrated) return;

    // Check if the current route is within the auth route group
    const inAuthGroup = segments[0] === 'auth';

    if (!user && !inAuthGroup) {
      // Redirect to login if user is not signed in and not already in auth flow
      router.replace('/auth/login');
      return;
    }

    if (user && inAuthGroup) {
      // Redirect to home if user is signed in but on an auth screen
      router.replace('/home');
      return;
    }

    // Strict Focus Mode guard: keep user on the active focus screen
    if (
      user &&
      hasActiveSession &&
      activeSession?.strictModeEnabled &&
      segments[0] !== 'focus-session'
    ) {
      router.replace('/focus-session');
    }
  }, [user, isLoading, hydrated, hasActiveSession, activeSession?.strictModeEnabled, segments, router]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const Notifications = getNotificationsModule();
    if (!Notifications) return;
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const target = response?.notification?.request?.content?.data?.route;
      if (target) {
        router.push(target);
      }
    });
    return () => subscription.remove();
  }, [router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <LoadingOverlay visible={true} />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <FocusProvider>
          <InnerLayout />
        </FocusProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
