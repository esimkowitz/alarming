import { dismissAlarm } from 'expo-alarm';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';

/**
 * The wake-up check, a few minutes after the alarm is over. Only the button ends
 * it. The native engine rings again if nobody answers, and useAlarmRouting leaves
 * this screen once it is over. iOS only.
 */
export default function AwakeScreen() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const deadline = useActiveAlarmStore((state) => state.activeAlarm?.challengeDeadline);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const secondsLeft = deadline
    ? Math.max(0, Math.ceil((new Date(deadline).getTime() - now) / 1000))
    : null;

  return (
    <View style={styles.container}>
      <View style={styles.question}>
        <Text style={styles.title} accessibilityRole="header">
          Are you awake?
        </Text>
        {secondsLeft !== null && (
          <Text style={styles.subtitle}>
            The alarm rings again in {secondsLeft} {secondsLeft === 1 ? 'second' : 'seconds'}
          </Text>
        )}
      </View>
      <Pressable
        style={styles.button}
        accessibilityRole="button"
        onPress={() => void dismissAlarm(alarmId).catch(console.error)}
      >
        <Text style={styles.buttonText}>I’m awake</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 32,
    paddingBottom: 64,
  },
  question: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    fontSize: 40,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 17,
    color: '#999',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  button: {
    backgroundColor: '#34c759',
    borderRadius: 16,
    paddingVertical: 20,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
});
