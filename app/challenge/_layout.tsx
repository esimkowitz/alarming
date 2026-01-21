import { useEffect, useState, useCallback, useRef } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { dismissAlarm } from '@/lib/scheduling';
import * as ExpoAlarm from 'expo-alarm';

/**
 * Challenge layout with countdown timer and completion handling.
 * Challenge completion is mandatory - no skip button.
 * Audio continues playing (handled by AlarmKit natively) until challenge is completed.
 */
export default function ChallengeLayout() {
  const router = useRouter();
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();

  const { activeAlarm, completeChallenge, extendChallengeDeadline } = useActiveAlarmStore();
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

  // Handle challenge completion
  const handleComplete = useCallback(async () => {
    if (!alarmId) return;

    // Dismiss the alarm (AlarmKit stops audio)
    await dismissAlarm(alarmId);
    completeChallenge();

    // Navigate home
    if (router.canGoBack()) {
      router.dismissAll();
    }
    router.replace('/');
  }, [alarmId, completeChallenge, router]);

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

      {/* Temporary completion button - placeholder until real challenges are implemented */}
      <Pressable style={styles.completeButton} onPress={handleComplete}>
        <Text style={styles.completeButtonText}>Complete Challenge</Text>
      </Pressable>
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
  completeButton: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    right: 20,
    backgroundColor: '#34c759',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
