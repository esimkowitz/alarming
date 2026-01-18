import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { ThemeWrapper } from '@/components/ThemeWrapper';
import { initializeDatabase } from '@/lib/db';
import { useAlarmsStore, useTargetsStore, useSettingsStore } from '@/lib/stores';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { isIOS26OrLater } from '@/lib/ios';
import {
  rescheduleAllAlarms,
  requestAlarmPermissions,
  useAlarmEvent,
  type AlarmFiredEvent,
  initializeNotificationHandlers,
  requestNotificationPermissions,
  refreshAllNotificationWindows,
} from '@/lib/scheduling';
import { playAlarmSound } from '@/lib/audio/player';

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

  // Initialize notification handlers (must be early, before events fire)
  useEffect(() => {
    if (Platform.OS === 'ios') {
      initializeNotificationHandlers();
    }
  }, []);

  // Initialize alarm system
  useEffect(() => {
    if (!dbReady) return;

    async function initializeAlarms() {
      // Request alarm permissions first
      const status = await requestAlarmPermissions();

      // Request notification permissions for iOS wake-up
      if (Platform.OS === 'ios') {
        await requestNotificationPermissions();
      }

      // Only reschedule if authorized
      if (status === 'authorized') {
        const alarms = useAlarmsStore.getState().alarms;
        await rescheduleAllAlarms(alarms);

        // Schedule notification rolling window for iOS
        if (Platform.OS === 'ios') {
          await refreshAllNotificationWindows(alarms);
        }
      }
    }

    initializeAlarms();
  }, [dbReady]);

  // Handle alarm fired events from native module
  const handleAlarmFired = useCallback(async (event: AlarmFiredEvent) => {
    const alarmId = event.id;

    // Find the alarm to get sound settings
    const alarm = useAlarmsStore.getState().alarms.find((a) => a.id === alarmId);
    if (!alarm) return;

    // Set active alarm state
    useActiveAlarmStore.getState().startAlarm(alarmId);

    try {
      // On iOS, native AVFoundation handles audio playback (uses media volume)
      // On Android, the foreground service handles audio
      // JS-side audio is not needed anymore

      // Navigate to ringing screen
      router.push(`/ringing/${alarmId}`);
    } catch (error) {
      console.error('Failed to handle alarm:', error);
      // Still navigate to ringing screen
      router.push(`/ringing/${alarmId}`);
    }
  }, []);

  // Listen for alarm events
  useAlarmEvent(handleAlarmFired);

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
