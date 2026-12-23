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
} from '@/lib/scheduling';
import {
  addChallengeStartedListener,
  getPendingChallengeAlarmId,
  clearChallengeState,
  scheduleChallengeSnooze,
  type ChallengeStartedEvent,
} from 'expo-alarm';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<Error | null>(null);
  const [loaded, error] = useFonts({
    ...FontAwesome.font,
  });

  const loadAlarms = useAlarmsStore((state) => state.loadAlarms);
  const loadTargets = useTargetsStore((state) => state.loadTargets);
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  // Initialize database and load data
  useEffect(() => {
    initializeDatabase()
      .then(() => {
        loadAlarms();
        loadTargets();
        loadSettings();
        setDbReady(true);
      })
      .catch(setDbError);
  }, [loadAlarms, loadTargets, loadSettings]);

  // Initialize alarm system
  useEffect(() => {
    if (!dbReady) return;

    async function initializeAlarms() {
      // Request alarm permissions first
      const status = await requestAlarmPermissions();

      // Only reschedule if authorized
      if (status === 'authorized') {
        const alarms = useAlarmsStore.getState().alarms;
        await rescheduleAllAlarms(alarms);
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

    // Check if we're in an active challenge (deadline not yet passed)
    const activeAlarm = useActiveAlarmStore.getState().activeAlarm;
    if (activeAlarm?.alarmId === alarmId && activeAlarm.inChallengeMode) {
      const deadline = activeAlarm.challengeDeadline
        ? new Date(activeAlarm.challengeDeadline).getTime()
        : 0;

      // If deadline is in the future, user is actively doing challenge - skip this event
      if (deadline > Date.now()) {
        return;
      }

      // Challenge timed out! Update store state before allowing re-ring
      useActiveAlarmStore.getState().challengeTimeout();
    }

    // If there's a pending challenge from stop intent (app opened via deep link),
    // skip the ringing screen - expo-router will handle routing to stop.tsx
    const pendingChallengeId = getPendingChallengeAlarmId();
    if (pendingChallengeId === alarmId) {
      console.log('[AlarmFired] Pending challenge detected, skipping ringing screen');
      return;
    }

    // Set active alarm state
    useActiveAlarmStore.getState().startAlarm(alarmId);

    // AlarmKit handles audio natively on iOS
    // On Android, the foreground service handles audio
    // Navigate to ringing screen
    router.push(`/ringing/${alarmId}`);
  }, []);

  // Handle challenge started event (user tapped Stop with challenge configured)
  const handleChallengeStarted = useCallback((event: ChallengeStartedEvent) => {
    const { alarmId } = event;

    // Find the alarm to get challenge type and sound
    const alarm = useAlarmsStore.getState().alarms.find((a) => a.id === alarmId);
    const challenge = alarm?.challenges.at(0);
    if (!alarm || !challenge) return;

    // Enter challenge mode in the store
    useActiveAlarmStore.getState().startChallengeMode();

    // Schedule the 60-second challenge snooze timer
    const soundId = alarm.soundId ?? 'bell';
    scheduleChallengeSnooze(alarmId, soundId).catch((error) => {
      console.warn('[ChallengeStarted] Failed to schedule challenge snooze:', error);
    });

    // Navigate to challenge screen
    router.push(`/challenge/${challenge.type}?alarmId=${alarmId}`);
  }, []);

  // Listen for alarm events
  useAlarmEvent(handleAlarmFired);

  // Listen for challenge started events
  useEffect(() => {
    const subscription = addChallengeStartedListener(handleChallengeStarted);
    return () => subscription.remove();
  }, [handleChallengeStarted]);

  // Deep links are handled automatically by expo-router via app/challenge/stop.tsx
  // This fallback checks UserDefaults in case the route handler missed it
  useEffect(() => {
    if (!dbReady) return;

    const pendingAlarmId = getPendingChallengeAlarmId();
    console.log('[Fallback] Pending alarm ID from UserDefaults:', pendingAlarmId);
    if (pendingAlarmId) {
      const alarm = useAlarmsStore.getState().alarms.find((a) => a.id === pendingAlarmId);
      const challenge = alarm?.challenges.at(0);
      console.log('[Fallback] Found alarm:', alarm?.id, 'challenge:', challenge?.type);
      if (challenge) {
        console.log('[Fallback] Navigating to challenge screen');
        // Initialize active alarm state first (required before startChallengeMode)
        useActiveAlarmStore.getState().startAlarm(pendingAlarmId);
        useActiveAlarmStore.getState().startChallengeMode();
        router.replace(`/challenge/${challenge.type}?alarmId=${pendingAlarmId}`);
        clearChallengeState();
      }
    }
  }, [dbReady]);

  useEffect(() => {
    if (error) throw error;
    if (dbError) throw dbError;
  }, [error, dbError]);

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

  // iOS 26+: Use fullScreenModal so ActionSheetIOS dimming works properly
  // (pageSheet modals clip the action sheet's dimming overlay)
  const alarmPresentationOptions = isIOS26
    ? {
        headerShown: false,
        presentation: 'fullScreenModal' as const,
        gestureDirection: 'vertical' as const,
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
