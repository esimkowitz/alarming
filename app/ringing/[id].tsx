import { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAlarmsStore } from '@/lib/stores/alarms';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { snoozeAlarm } from '@/lib/scheduling';
import * as ExpoAlarm from 'expo-alarm';
import { formatTime } from '@/lib/utils/time';
import type { Alarm } from '@/lib/types';

export default function RingingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { alarms } = useAlarmsStore();
  const {
    activeAlarm,
    startAlarm,
    snooze: storeSnooze,
    dismiss: storeDismiss,
  } = useActiveAlarmStore();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [alarm, setAlarm] = useState<Alarm | null>(null);

  // Find the alarm
  useEffect(() => {
    const found = alarms.find((a) => a.id === id);
    setAlarm(found ?? null);
  }, [id, alarms]);

  // Start alarm state on mount
  // Note: Audio is handled by AlarmKit natively - no JS audio needed
  useEffect(() => {
    if (!alarm || !id) return;
    startAlarm(id);
  }, [alarm, id, startAlarm]);

  // Update clock every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleSnooze = useCallback(async () => {
    if (!alarm || !activeAlarm) return;

    // Increment snooze count in store
    storeSnooze();

    // Schedule snooze with native alarm system (AlarmKit stops audio when alarm is canceled)
    await snoozeAlarm(alarm.id, alarm.snoozeDurationMinutes);

    // Navigate back to home
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [alarm, activeAlarm, storeSnooze, router]);

  const handleStop = useCallback(async () => {
    if (!alarm) return;

    const hasChallenge = alarm.challengeType && alarm.challengeType !== 'none';

    // Call native stopAlarm with challenge awareness
    // - If hasChallenge: schedules 60s challenge snooze + emits event to navigate to challenge
    // - If no challenge: dismisses immediately
    await ExpoAlarm.stopAlarm(alarm.id, !!hasChallenge);

    // If no challenge, we dismissed - navigate home
    if (!hasChallenge) {
      storeDismiss();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/');
      }
    }
    // If challenge, the event listener in _layout.tsx will handle navigation
  }, [alarm, storeDismiss, router]);

  // Calculate remaining snoozes
  // Snooze is disabled when:
  // 1. No snoozes remaining (existing logic)
  // 2. OR user is in challenge mode (tapped Stop with challenge, now re-ringing)
  const snoozesRemaining = alarm ? alarm.maxSnoozes - (activeAlarm?.snoozeCount ?? 0) : 0;
  const canSnooze = snoozesRemaining > 0 && !activeAlarm?.inChallengeMode;

  // Format current time
  const timeString = formatTime(currentTime.getHours(), currentTime.getMinutes());

  if (!alarm) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Alarm not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Current time */}
      <Text style={styles.time}>{timeString}</Text>

      {/* Alarm label */}
      <Text style={styles.label}>{alarm.label}</Text>

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        {canSnooze && (
          <Pressable style={[styles.button, styles.snoozeButton]} onPress={handleSnooze}>
            <Text style={styles.snoozeButtonText}>Snooze</Text>
            <Text style={styles.snoozeSubtext}>
              {alarm.snoozeDurationMinutes} min • {snoozesRemaining} left
            </Text>
          </Pressable>
        )}

        <Pressable style={[styles.button, styles.dismissButton]} onPress={handleStop}>
          <Text style={styles.dismissButtonText}>
            {alarm.challengeType && alarm.challengeType !== 'none' ? 'Stop' : 'Dismiss'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    padding: 32,
  },
  time: {
    fontSize: 80,
    fontWeight: '200',
    color: '#fff',
    letterSpacing: -2,
  },
  label: {
    fontSize: 24,
    color: '#999',
    marginTop: 8,
    marginBottom: 64,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  button: {
    paddingVertical: 20,
    paddingHorizontal: 32,
    borderRadius: 16,
    alignItems: 'center',
  },
  snoozeButton: {
    backgroundColor: '#333',
  },
  snoozeButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  snoozeSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  dismissButton: {
    backgroundColor: '#ff3b30',
  },
  dismissButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  errorText: {
    fontSize: 18,
    color: '#ff3b30',
  },
});
