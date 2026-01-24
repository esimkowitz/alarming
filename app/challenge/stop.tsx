import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { useAlarmsStore } from '@/lib/stores';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { clearChallengeState, scheduleChallengeSnooze } from 'expo-alarm';

/**
 * Deep link handler for stop intent: alarming://challenge/stop?alarmId={id}
 *
 * This screen is automatically routed to by expo-router when the app opens
 * via the stop intent deep link. It initializes challenge mode and redirects
 * to the appropriate challenge screen.
 */
export default function StopIntentHandler() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  console.log('[StopIntent] Screen mounted, alarmId:', alarmId);

  useEffect(() => {
    console.log('[StopIntent] useEffect running, alarmId:', alarmId);
    if (!alarmId) {
      console.log('[StopIntent] No alarmId, going home');
      router.replace('/');
      return;
    }

    const alarm = useAlarmsStore.getState().alarms.find((a) => a.id === alarmId);
    console.log('[StopIntent] Found alarm:', alarm?.id, 'challengeType:', alarm?.challengeType);

    if (!alarm || !alarm.challengeType || alarm.challengeType === 'none') {
      console.log('[StopIntent] No challenge configured, going home');
      router.replace('/');
      return;
    }

    // Initialize active alarm state (required before startChallengeMode)
    useActiveAlarmStore.getState().startAlarm(alarmId);
    // Enter challenge mode
    useActiveAlarmStore.getState().startChallengeMode();
    // Clear the pending challenge state from UserDefaults
    clearChallengeState();

    // Schedule the 60-second challenge snooze timer
    // This will re-ring if the user doesn't complete the challenge in time
    const soundId = alarm.soundId ?? 'bell';
    console.log('[StopIntent] Scheduling challenge snooze with soundId:', soundId);
    scheduleChallengeSnooze(alarmId, soundId).catch((error) => {
      console.warn('[StopIntent] Failed to schedule challenge snooze:', error);
    });

    console.log('[StopIntent] Redirecting to challenge:', alarm.challengeType);
    // Navigate to the actual challenge screen
    router.replace(`/challenge/${alarm.challengeType}?alarmId=${alarmId}`);
  }, [alarmId]);

  // Show loading while redirecting
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
