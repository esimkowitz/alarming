import { useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import { Platform, StyleSheet, View, Text, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { dismissAlarm, extendChallengeDeadline } from 'expo-alarm';

interface ChallengeWrapperProps {
  title: string;
  subtitle: string;
  children?: ReactNode;
}

/**
 * Wrapper for challenge screens that provides:
 * - Countdown timer display
 * - "Complete Challenge" button (temporary until real challenges implemented)
 * - Automatic deadline extension on user interaction
 * - Navigation on completion
 */
export function ChallengeWrapper({ title, subtitle, children }: ChallengeWrapperProps) {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const router = useRouter();

  const { activeAlarm, completeChallenge } = useActiveAlarmStore();

  const [remainingSeconds, setRemainingSeconds] = useState(60);
  const lastExtensionRef = useRef<number>(0);

  // Update countdown every second
  useEffect(() => {
    if (!activeAlarm?.challengeDeadline) return;

    const updateCountdown = () => {
      const deadline = new Date(activeAlarm.challengeDeadline!).getTime();
      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [activeAlarm?.challengeDeadline]);

  // Extend deadline on user interaction (debounced to 2s)
  const handleInteraction = useCallback(async () => {
    if (!alarmId) return;

    const now = Date.now();
    if (now - lastExtensionRef.current < 2000) return; // Debounce 2s

    lastExtensionRef.current = now;
    await extendChallengeDeadline(alarmId);

    // Also update store deadline optimistically
    useActiveAlarmStore.getState().extendChallengeDeadline();
  }, [alarmId]);

  // Handle challenge completion
  const handleComplete = useCallback(async () => {
    if (!alarmId) return;

    await dismissAlarm(alarmId);
    // The native engine reports that the alarm is over, and useAlarmRouting goes home
    if (Platform.OS === 'ios') return;

    completeChallenge();

    // Navigate home (dismiss any modals first, then replace to home)
    if (router.canDismiss()) {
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
      {/* Countdown timer */}
      <View style={styles.timerContainer}>
        <Text style={styles.timerLabel}>Time remaining</Text>
        <Text style={[styles.timer, remainingSeconds <= 10 && styles.timerWarning]}>
          {formatTime(remainingSeconds)}
        </Text>
        {activeAlarm?.soundIsQuiet && (
          <Text style={styles.quietHint}>Your volume is low. Turn it up to hear the alarm.</Text>
        )}
      </View>

      {/* Challenge content */}
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {children}
      </View>

      {/* Complete button (temporary) */}
      <View style={styles.buttonContainer}>
        <Pressable style={styles.completeButton} onPress={handleComplete}>
          <Text style={styles.completeButtonText}>Complete Challenge</Text>
        </Pressable>
        <Text style={styles.tempNote}>
          (Temporary button - real challenge logic not yet implemented)
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 24,
  },
  timerContainer: {
    alignItems: 'center',
    marginTop: 48,
  },
  timerLabel: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  timer: {
    fontSize: 48,
    fontWeight: '200',
    color: '#fff',
    fontVariant: ['tabular-nums'],
  },
  quietHint: {
    fontSize: 14,
    color: '#ff9500',
    marginTop: 8,
  },
  timerWarning: {
    color: '#ff3b30',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  buttonContainer: {
    marginBottom: 48,
    alignItems: 'center',
  },
  completeButton: {
    backgroundColor: '#34c759',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  completeButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  tempNote: {
    fontSize: 12,
    color: '#666',
    marginTop: 12,
    fontStyle: 'italic',
  },
});
