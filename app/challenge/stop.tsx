import { useEffect, useState, useCallback, useRef } from 'react';
import { StyleSheet, View, Text, Pressable, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { playAlarmSound, stopAlarmSound as stopJsAlarmSound } from '@/lib/audio/player';
import { dismissAlarm as dismissScheduledAlarm } from '@/lib/scheduling';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores';
import * as ExpoAlarm from 'expo-alarm';

const COUNTDOWN_DURATION = 60; // 60 seconds

/**
 * Challenge Stop Screen
 *
 * This screen is shown when the user taps "Stop" on the AlarmKit Lock Screen UI.
 * It displays a countdown timer before audio resumes at media volume.
 *
 * Flow:
 * 1. User taps Stop on Lock Screen → App opens to this screen
 * 2. AlarmKit audio stops (handled by the intent)
 * 3. 60-second countdown timer starts
 * 4. User can:
 *    - Wait for timer to expire → Audio resumes at media volume
 *    - Tap "Close" → Audio resumes at media volume immediately
 *    - Tap "Complete Challenge" → Alarm is fully dismissed
 */
export default function StopChallengeScreen() {
  const router = useRouter();
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const { dismiss: storeDismiss } = useActiveAlarmStore();
  const alarms = useAlarmsStore((state) => state.alarms);

  // Look up the alarm to get sound settings
  const alarm = alarms.find((a) => a.id === alarmId);

  // Calculate initial time remaining from stored challenge start time
  const getInitialTimeRemaining = (): number => {
    const startTime = ExpoAlarm.getChallengeStartTime();
    if (startTime) {
      const elapsed = Math.floor(Date.now() / 1000 - startTime);
      const remaining = Math.max(0, COUNTDOWN_DURATION - elapsed);
      console.log('[StopChallenge] Resuming countdown, elapsed:', elapsed, 'remaining:', remaining);
      return remaining;
    }
    return COUNTDOWN_DURATION;
  };

  const [timeRemaining, setTimeRemaining] = useState(getInitialTimeRemaining);
  const [audioResumed, setAudioResumed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Get sound info from alarm store or defaults
  const soundId = alarm?.soundId ?? 'bell';
  const volume = alarm?.volume ?? 1;

  // Resume alarm audio at media volume
  const resumeAudio = useCallback(async () => {
    if (audioResumed) return;
    setAudioResumed(true);

    console.log('[StopChallenge] Resuming audio at media volume:', soundId);
    await playAlarmSound(soundId, volume);
  }, [soundId, volume, audioResumed]);

  // Dismiss the alarm completely
  const handleDismiss = useCallback(async () => {
    // Stop countdown
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Stop all audio
    stopJsAlarmSound();
    ExpoAlarm.stopAlarmSound();

    // Dismiss in scheduling system
    if (alarmId) {
      try {
        await dismissScheduledAlarm(alarmId);
      } catch (e) {
        console.warn('[StopChallenge] Error dismissing alarm:', e);
      }
    }

    // Clear challenge state
    ExpoAlarm.clearChallengeState();

    // Update store
    storeDismiss();

    // Navigate home
    if (router.canGoBack()) {
      router.dismissAll();
    }
    router.replace('/');
  }, [alarmId, storeDismiss, router]);

  // Handle "Close" button - resume audio immediately
  const handleClose = useCallback(async () => {
    // Stop countdown
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    // Resume audio at media volume
    await resumeAudio();

    // Navigate to ringing screen
    if (alarmId) {
      router.replace(`/ringing/${alarmId}`);
    } else {
      router.replace('/');
    }
  }, [alarmId, router, resumeAudio]);

  // Countdown timer effect
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          // Timer expired - resume audio
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // When timer reaches 0, resume audio and navigate
  useEffect(() => {
    if (timeRemaining === 0 && !audioResumed) {
      resumeAudio().then(() => {
        if (alarmId) {
          router.replace(`/ringing/${alarmId}`);
        }
      });
    }
  }, [timeRemaining, audioResumed, alarmId, router, resumeAudio]);

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Alarm Paused</Text>
        <Text style={styles.subtitle}>Audio will resume in:</Text>

        <View style={styles.timerContainer}>
          <Text style={styles.timer}>{formatTime(timeRemaining)}</Text>
        </View>

        <Text style={styles.hint}>Complete a challenge to dismiss the alarm</Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable style={styles.closeButton} onPress={handleClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>

        <Pressable style={styles.dismissButton} onPress={handleDismiss}>
          <Text style={styles.dismissButtonText}>Complete Challenge</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'space-between',
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#888',
    marginBottom: 24,
  },
  timerContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 24,
    paddingHorizontal: 48,
    paddingVertical: 32,
    marginBottom: 24,
  },
  timer: {
    fontSize: 72,
    fontWeight: '200',
    color: '#fff',
    fontVariant: ['tabular-nums'],
  },
  hint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  buttonContainer: {
    gap: 12,
  },
  closeButton: {
    backgroundColor: '#333',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  dismissButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  dismissButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
