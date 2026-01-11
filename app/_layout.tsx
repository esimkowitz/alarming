import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { ThemeWrapper } from '@/components/ThemeWrapper';
import { initializeDatabase } from '@/lib/db';
import { useAlarmsStore, useTargetsStore, useSettingsStore } from '@/lib/stores';
import { isIOS26OrLater } from '@/lib/ios';
import {
  requestNotificationPermissions,
  rescheduleAllAlarms,
  registerBackgroundFetch,
  cancelBackupNotification,
} from '@/lib/scheduling';

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
    priority: Notifications.AndroidNotificationPriority.MAX,
  }),
});

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [loaded, error] = useFonts({
    ...FontAwesome.font,
  });

  const loadAlarms = useAlarmsStore((state) => state.loadAlarms);
  const loadTargets = useTargetsStore((state) => state.loadTargets);
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  // Initialize database and load data
  useEffect(() => {
    initializeDatabase();
    loadAlarms();
    loadTargets();
    loadSettings();
    setDbReady(true);
  }, [loadAlarms, loadTargets, loadSettings]);

  // Initialize notifications
  useEffect(() => {
    if (!dbReady) return;

    // Request permissions
    requestNotificationPermissions();

    // Register background fetch for alarm schedule maintenance
    registerBackgroundFetch();

    // Reschedule all alarms on app launch (handles timezone changes, reinstalls, etc.)
    const alarms = useAlarmsStore.getState().alarms;
    rescheduleAllAlarms(alarms);

    // Listen for notification responses (when user taps notification)
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      const alarmId = data?.alarmId as string | undefined;

      if (alarmId) {
        // Cancel backup notification since we're handling the alarm
        cancelBackupNotification(alarmId);

        // Navigate to ringing screen
        router.push(`/ringing/${alarmId}`);
      }
    });

    return () => subscription.remove();
  }, [dbReady]);

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [loaded, dbReady]);

  if (!loaded || !dbReady) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

  // iOS 26+ uses modal (pageSheet) presentation - full-screen sheet sliding up from bottom
  const alarmPresentationOptions = isIOS26
    ? {
        headerShown: false,
        presentation: 'modal' as const,
        gestureDirection: 'vertical' as const,
        contentStyle: { backgroundColor: 'transparent' },
      }
    : {
        headerShown: false,
      };

  return (
    <ThemeWrapper>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="alarm" options={alarmPresentationOptions} />
        <Stack.Screen
          name="ringing/[id]"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/qr"
          options={{
            title: 'Scan QR Code',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/nfc"
          options={{
            title: 'Scan NFC Tag',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/math"
          options={{
            title: 'Math Challenge',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/memory"
          options={{
            title: 'Memory Game',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
      </Stack>
    </ThemeWrapper>
  );
}
