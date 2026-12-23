import { snoozeAlarm, stopAlarm } from 'expo-alarm';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View, Text, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAlarmsStore } from '@/lib/stores/alarms';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { formatTime } from '@/lib/utils/time';

export default function RingingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const alarm = useAlarmsStore((state) => state.alarms.find((a) => a.id === id));
  const { activeAlarm, snooze: storeSnooze, dismiss: storeDismiss } = useActiveAlarmStore();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // On iOS the native engine reports what happens next, and useAlarmRouting
  // changes the screen. On Android this screen does both.
  const isAndroid = Platform.OS === 'android';

  const goHome = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleSnooze = async () => {
    if (!alarm) return;

    await snoozeAlarm(alarm.id, alarm.snoozeDurationMinutes);
    if (isAndroid) {
      storeSnooze();
      goHome();
    }
  };

  const handleStop = async () => {
    if (!alarm) return;

    const hasChallenge = alarm.challenges.length > 0;
    await stopAlarm(alarm.id, hasChallenge);
    if (isAndroid && !hasChallenge) {
      storeDismiss();
      goHome();
    }
  };

  const snoozesRemaining =
    activeAlarm?.snoozesLeft ?? (alarm ? alarm.maxSnoozes - (activeAlarm?.snoozeCount ?? 0) : 0);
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
            {alarm.challenges.length > 0 ? 'Stop' : 'Dismiss'}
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
