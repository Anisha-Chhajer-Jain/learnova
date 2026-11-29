import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { getNotificationsModule } from '../services/notificationsClient';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { FocusProvider, useFocus } from '../context/FocusContext';
import { NotificationProvider } from '../context/NotificationContext';
import { DrawerProvider } from '../context/DrawerContext';
import AppDrawer from '../components/AppDrawer';
import LoadingOverlay from '../src/components/LoadingOverlay';

function InnerLayout() {
  const { isLoading, user } = useAuth();
  const { hydrated, activeSession, hasActiveSession } = useFocus();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || !hydrated) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!user && !inAuthGroup) {
      router.replace('/auth/login');
      return;
    }

    if (user && inAuthGroup) {
      router.replace('/home');
      return;
    }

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

  return (
    <View style={{ flex: 1 }}>
      <Slot />
      <AppDrawer />
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <FocusProvider>
          <DrawerProvider>
            <InnerLayout />
          </DrawerProvider>
        </FocusProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
