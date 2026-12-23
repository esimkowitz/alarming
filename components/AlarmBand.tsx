import { memo } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Text as SvgText } from 'react-native-svg';

import Colors, { bandFor } from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import type { Alarm, ChallengeType } from '@/lib/types';
import { describeDays } from '@/lib/utils/nextAlarm';
import { formatTime, splitTime } from '@/lib/utils/time';
import { BellSwitch } from './BellSwitch';
import { ChallengeIcon } from './ChallengeIcon';
import { useColorScheme } from './useColorScheme';

const TIME_SIZE = 58;

const CHALLENGE_NAMES: Record<ChallengeType, string> = {
  math: 'math',
  memory: 'memory',
  qr: 'a code',
  nfc: 'a tag',
};

interface AlarmBandProps {
  alarm: Alarm;
  now: Date;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
  onDelete: (id: string) => void;
}

/** One alarm: a full-width band in the colour of the sky when it rings. An outline while it is off. */
export const AlarmBand = memo(function AlarmBand({
  alarm,
  now,
  onToggle,
  onPress,
  onDelete,
}: AlarmBandProps) {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const { background, text } = alarm.enabled
    ? colors.bands[bandFor(alarm.hour, alarm.minute)]
    : { background: colors.background, text: colors.secondaryText };

  const wakeCheckAt = useActiveAlarmStore(({ activeAlarm }) =>
    activeAlarm?.alarmId === alarm.id ? activeAlarm.wakeCheckAt : null
  );
  const wakeCheck = wakeCheckAt ? new Date(wakeCheckAt) : null;
  const when = wakeCheck
    ? `wake-up check at ${formatTime(wakeCheck.getHours(), wakeCheck.getMinutes())}`
    : describeDays(alarm, now);

  const { time, period } = splitTime(alarm.hour, alarm.minute);
  const challenges = alarm.challenges.map(({ type }) => CHALLENGE_NAMES[type]).join(', then ');

  const confirmDelete = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Delete'],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 0,
          title: alarm.label,
        },
        (index) => index === 1 && onDelete(alarm.id)
      );
    } else {
      Alert.alert(alarm.label, 'What would you like to do?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(alarm.id) },
      ]);
    }
  };

  return (
    <View style={[styles.band, { backgroundColor: background, paddingRight: insets.right + 18 }]}>
      <Pressable
        style={({ pressed }) => [styles.details, pressed && styles.pressed]}
        onPress={() => onPress(alarm.id)}
        onLongPress={confirmDelete}
        accessibilityRole="button"
        accessibilityLabel={[
          formatTime(alarm.hour, alarm.minute),
          alarm.label,
          when,
          challenges && `stopped with ${challenges}`,
        ]
          .filter(Boolean)
          .join(', ')}
        accessibilityHint="Opens the alarm"
        accessibilityActions={[{ name: 'delete', label: 'Delete' }]}
        onAccessibilityAction={confirmDelete}
      >
        <View style={styles.timeRow}>
          {alarm.enabled ? (
            <Text style={[styles.time, { color: text }]} maxFontSizeMultiplier={1.2}>
              {time}
            </Text>
          ) : (
            <OutlinedTime color={text}>{time}</OutlinedTime>
          )}
          <Text style={[styles.period, { color: text }]} maxFontSizeMultiplier={1.6}>
            {period}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.info, { color: text }]} maxFontSizeMultiplier={2}>
            <Text style={styles.name}>{alarm.label}</Text>
            {`, ${when}`}
          </Text>
          {alarm.challenges.map(({ type }, index) => (
            <ChallengeIcon key={index} type={type} size={24} color={text} />
          ))}
        </View>
      </Pressable>
      <BellSwitch
        value={alarm.enabled}
        onValueChange={() => onToggle(alarm.id)}
        color={text}
        accessibilityLabel={`${alarm.label}, ${formatTime(alarm.hour, alarm.minute)}`}
      />
    </View>
  );
});

/** React Native cannot outline text, so this draws it over an invisible copy that makes the room. */
function OutlinedTime({ children, color }: { children: string; color: string }) {
  return (
    <View>
      <Text style={[styles.time, styles.invisible]} allowFontScaling={false}>
        {children}
      </Text>
      <Svg style={styles.outline}>
        <SvgText
          y={TIME_SIZE * 0.93}
          fontFamily={Fonts.display}
          fontSize={TIME_SIZE}
          fill="none"
          stroke={color}
          strokeWidth={2}
        >
          {children}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    minHeight: 118,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 24,
  },
  details: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.6,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  time: {
    fontFamily: Fonts.display,
    fontSize: TIME_SIZE,
    lineHeight: TIME_SIZE * 1.12,
    fontVariant: ['tabular-nums'],
  },
  invisible: {
    opacity: 0,
  },
  outline: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    // The outline is wider than the text it follows
    right: -4,
  },
  period: {
    fontFamily: Fonts.bold,
    fontSize: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  info: {
    flexShrink: 1,
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  name: {
    fontFamily: Fonts.bold,
  },
});
