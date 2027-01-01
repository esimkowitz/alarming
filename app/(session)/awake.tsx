import { confirmAwake } from 'expo-alarm';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BigButton } from '@/components/BigButton';
import { DoubleVision } from '@/components/DoubleVision';
import { useColorScheme } from '@/components/useColorScheme';
import { useSecondsUntil } from '@/components/useSecondsUntil';
import { WakeLayout } from '@/components/WakeLayout';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN } from '@/constants/Layout';
import { answerBy, useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { count } from '@/lib/utils/time';

/**
 * The wake-up check, a few minutes after the alarm is over. Only the button ends
 * it. The native engine rings again if nobody answers, and useAlarmRouting leaves
 * this screen once it is over.
 */
export default function AwakeScreen() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const { wake } = Colors[useColorScheme()];

  const minutes = useAlarmsStore(
    (state) => state.alarms.find(({ id }) => id === alarmId)?.wakeCheckMinutes
  );
  const secondsLeft = useSecondsUntil(useActiveAlarmStore(({ session }) => answerBy(session)));

  return (
    <WakeLayout
      background={wake.check}
      mood="oneEyeOpen"
      clock={{ ofWidth: 1.33, ofHeight: 0.62 }}
      text={() => (
        <View style={styles.question}>
          <DoubleVision size={64} blur={5} color={wake.text}>
            Still up?
          </DoubleVision>
          <Text style={[styles.explanation, { color: wake.text }]}>
            {minutes ? `It’s been ${count(minutes, 'minute')}. ` : ''}
            {secondsLeft === null
              ? 'If you don’t answer, the alarm keeps ringing.'
              : `If you don’t answer, the alarm rings again in ${count(secondsLeft, 'second')}.`}
          </Text>
        </View>
      )}
      actions={
        <BigButton title="I’m up" onPress={() => void confirmAwake(alarmId).catch(console.error)} />
      }
    />
  );
}

const styles = StyleSheet.create({
  question: {
    paddingHorizontal: PAGE_MARGIN,
  },
  explanation: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    lineHeight: 27,
    maxWidth: 320,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
});
