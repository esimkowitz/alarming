import { useEffect, useState, useCallback, useRef } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import * as ExpoAlarm from 'expo-alarm';

/**
 * Challenge layout with countdown timer and completion handling.
 * Challenge completion is mandatory - no skip button.
 * Audio continues playing (handled by AlarmKit natively) until challenge is completed.
 */
export default function ChallengeLayout() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();

  const { activeAlarm, extendChallengeDeadline } = useActiveAlarmStore();
  const [remainingSeconds, setRemainingSeconds] = useState(60);

  // Track last interaction time for JS-side debouncing
  const lastInteractionRef = useRef<number>(0);

  // Update countdown timer
  useEffect(() => {
    if (!activeAlarm?.challengeDeadline) return;

    const updateRemaining = () => {
      const deadline = new Date(activeAlarm.challengeDeadline!).getTime();
      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);

    return () => clearInterval(interval);
  }, [activeAlarm?.challengeDeadline]);

  // Handle user interaction - extend deadline (debounced)
  const handleInteraction = useCallback(async () => {
    if (!alarmId) return;

    // JS-side debounce: 2 seconds between extensions
    const now = Date.now();
    if (now - lastInteractionRef.current < 2000) return;
    lastInteractionRef.current = now;

    // Update store and call native
    extendChallengeDeadline();
    try {
      await ExpoAlarm.extendChallengeDeadline(alarmId);
    } catch (error) {
      console.warn('Failed to extend challenge deadline:', error);
    }
  }, [alarmId, extendChallengeDeadline]);


  // Format remaining time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container} onTouchStart={handleInteraction}>
      <Stack
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: '#000' },
          headerTintColor: '#fff',
          headerTitle: () => (
            <View style={styles.headerTitle}>
              <Text style={styles.headerTitleText}>Challenge</Text>
              <Text
                style={[
                  styles.countdown,
                  remainingSeconds <= 10 && styles.countdownUrgent,
                ]}
              >
                {formatTime(remainingSeconds)}
              </Text>
            </View>
          ),
        }}
      >
        <Stack.Screen name="math" options={{ title: 'Math Challenge' }} />
        <Stack.Screen name="memory" options={{ title: 'Memory Challenge' }} />
        <Stack.Screen name="qr" options={{ title: 'Scan QR Code' }} />
        <Stack.Screen name="nfc" options={{ title: 'Tap NFC Tag' }} />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  headerTitle: {
    alignItems: 'center',
  },
  headerTitleText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  countdown: {
    color: '#ff9500',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  countdownUrgent: {
    color: '#ff3b30',
  },
});
