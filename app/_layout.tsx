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
import * as ExpoAlarm from 'expo-alarm';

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

  // Check for pending challenge state on iOS launch (from StopAlarmIntent)
  useEffect(() => {
    if (Platform.OS !== 'ios' || !dbReady) return;

    const pendingAlarmId = ExpoAlarm.getPendingChallengeAlarmId();
    if (pendingAlarmId) {
      console.log('[RootLayout] Found pending challenge for alarm:', pendingAlarmId);
      // Navigate to challenge screen - the stop screen will calculate remaining time
      router.replace(`/challenge/stop?alarmId=${pendingAlarmId}`);
    }
  }, [dbReady]);

  // Listen for Stop button pressed on Lock Screen UI (works when app is running)
  useEffect(() => {
    const subscription = ExpoAlarm.addStopPressedListener((event) => {
      console.log('[RootLayout] Stop pressed for alarm:', event.alarmId);
      // Navigate to challenge screen
      router.push(`/challenge/stop?alarmId=${event.alarmId}`);
    });

    return () => subscription.remove();
  }, []);

  // Initialize alarm system
  useEffect(() => {
    if (!dbReady) return;

    async function initializeAlarms() {
      try {
        // Request alarm permissions first
        console.log('[initializeAlarms] Requesting permissions...');
        const status = await requestAlarmPermissions();
        console.log('[initializeAlarms] Permission status:', status);

        // Request notification permissions for iOS wake-up
        if (Platform.OS === 'ios') {
          await requestNotificationPermissions();
        }

        // Only reschedule if authorized
        if (status === 'authorized') {
          const alarms = useAlarmsStore.getState().alarms;
          console.log('[initializeAlarms] Rescheduling', alarms.length, 'alarms...');
          await rescheduleAllAlarms(alarms);
          console.log('[initializeAlarms] Alarms rescheduled successfully');

          // Schedule notification rolling window for iOS
          if (Platform.OS === 'ios') {
            console.log('[initializeAlarms] Scheduling notification rolling windows...');
            await refreshAllNotificationWindows(alarms);
            console.log('[initializeAlarms] Notification windows scheduled');
          }
        }
      } catch (error) {
        console.error('[initializeAlarms] Error:', error);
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
          name="challenge"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            gestureEnabled: false,
          }}
        />
      </Stack>
    </ThemeWrapper>
  );
}
