import { snoozeAlarm, stopAlarm } from 'expo-alarm';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BigButton } from '@/components/BigButton';
import { DoubleVision } from '@/components/DoubleVision';
import { TextButton } from '@/components/TextButton';
import { useColorScheme } from '@/components/useColorScheme';
import { useNow } from '@/components/useNow';
import { WakeLayout } from '@/components/WakeLayout';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN } from '@/constants/Layout';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarm } from '@/lib/stores/alarms';
import { nameOf } from '@/lib/types';
import { formatTime, splitTime } from '@/lib/utils/time';

/** Only asks the native engine, which says what happens next. useAlarmRouting then changes the screen. */
export default function RingingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wake } = Colors[useColorScheme()];
  const now = useNow();

  const alarm = useAlarm(id);
  const session = useActiveAlarmStore((state) => state.session);
  const snoozesLeft = session?.snoozesLeft ?? 0;

  const { time } = splitTime(now.getHours(), now.getMinutes());

  return (
    <WakeLayout
      background={wake.steps[0]}
      mood="startled"
      clock={{ ofWidth: 1.13, ofHeight: 0.55 }}
      text={(width) => {
        // "10:45" is wider than "7:00", and neither may touch the edges with its ghosts
        const timeSize = width * (time.length > 4 ? 0.28 : 0.338);
        return (
          <View style={styles.text}>
            <Text style={[styles.label, { color: wake.text }]} numberOfLines={2}>
              {alarm ? nameOf(alarm) : 'Alarm not found'}
            </Text>
            <DoubleVision
              size={timeSize}
              blur={timeSize * 0.15}
              color={wake.text}
              accessibilityLabel={formatTime(now.getHours(), now.getMinutes())}
            >
              {time}
            </DoubleVision>
          </View>
        );
      }}
      actions={
        alarm && (
          <View style={styles.buttons}>
            <BigButton
              title={session?.asksForChallenge ? 'Wake up and stop it' : 'Stop'}
              onPress={() => void stopAlarm(id).catch(console.error)}
            />
            {snoozesLeft > 0 && (
              <TextButton
                title={`Snooze ${alarm.snoozeDurationMinutes} min, ${snoozesLeft} left`}
                color={wake.text}
                onPress={() => void snoozeAlarm(id).catch(console.error)}
              />
            )}
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  text: {
    alignItems: 'center',
    gap: 10,
  },
  label: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    paddingHorizontal: PAGE_MARGIN,
    textAlign: 'center',
  },
  buttons: {
    gap: 6,
  },
});
