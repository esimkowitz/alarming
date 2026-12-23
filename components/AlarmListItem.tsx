import { Pressable, StyleSheet, View, Text, Platform, ActionSheetIOS, Alert } from 'react-native';

import { Switch } from './ui';
import { MaterialIcons } from '@expo/vector-icons';

import Colors from '@/constants/Colors';
import { useAccentColor } from './useAccentColor';
import { useColorScheme } from './useColorScheme';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { formatTime, formatRepeatDays } from '@/lib/utils/time';
import type { Alarm, ChallengeType } from '@/lib/types';

interface AlarmListItemProps {
  alarm: Alarm;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
  onDelete: (id: string) => void;
}

const CHALLENGE_ICONS: Record<ChallengeType, keyof typeof MaterialIcons.glyphMap> = {
  qr: 'qr-code',
  nfc: 'nfc',
  math: 'calculate',
  memory: 'grid-view',
};

export function AlarmListItem({ alarm, onToggle, onPress, onDelete }: AlarmListItemProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const accentColor = useAccentColor();
  const wakeCheckAt = useActiveAlarmStore(({ activeAlarm }) =>
    activeAlarm?.alarmId === alarm.id ? activeAlarm.wakeCheckAt : null
  );
  const wakeCheck = wakeCheckAt ? new Date(wakeCheckAt) : null;
  const wakeCheckText =
    wakeCheck && `Wake-up check at ${formatTime(wakeCheck.getHours(), wakeCheck.getMinutes())}`;

  const timeText = formatTime(alarm.hour, alarm.minute);
  const daysText = formatRepeatDays(alarm.repeatDays, alarm.hour, alarm.minute);

  const handleLongPress = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Delete'],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 0,
          title: alarm.label,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            onDelete(alarm.id);
          }
        }
      );
    } else {
      Alert.alert(alarm.label, 'What would you like to do?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(alarm.id) },
      ]);
    }
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: pressed ? colors.separator : colors.background },
        !alarm.enabled && styles.disabled,
      ]}
      onPress={() => onPress(alarm.id)}
      onLongPress={handleLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${alarm.label} alarm at ${timeText}, ${daysText}, ${alarm.enabled ? 'enabled' : 'disabled'}${wakeCheckText ? `. ${wakeCheckText}` : ''}`}
    >
      <View style={styles.content}>
        <Text style={[styles.time, { color: colors.text }, !alarm.enabled && { opacity: 0.4 }]}>
          {timeText}
        </Text>
        <View style={styles.infoRow}>
          <Text
            style={[
              styles.label,
              { color: colors.secondaryText },
              !alarm.enabled && { opacity: 0.4 },
            ]}
            numberOfLines={1}
          >
            {alarm.label}
          </Text>
          {alarm.label && daysText && (
            <Text style={[styles.separator, { color: colors.secondaryText }]}> · </Text>
          )}
          <Text
            style={[
              styles.days,
              { color: colors.secondaryText },
              !alarm.enabled && { opacity: 0.4 },
            ]}
          >
            {daysText}
          </Text>
          {alarm.challenges.map((challenge, index) => (
            <MaterialIcons
              key={index}
              name={CHALLENGE_ICONS[challenge.type]}
              size={14}
              color={colors.secondaryText}
              style={[styles.challengeIcon, !alarm.enabled && { opacity: 0.4 }]}
            />
          ))}
        </View>
        {wakeCheckText && (
          <Text style={[styles.wakeCheck, { color: accentColor }]}>{wakeCheckText}</Text>
        )}
      </View>
      <View onStartShouldSetResponder={() => true} onTouchEnd={(e) => e.stopPropagation()}>
        <Switch value={alarm.enabled} onValueChange={() => onToggle(alarm.id)} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 80,
  },
  disabled: {
    opacity: 1,
  },
  content: {
    flex: 1,
    marginRight: 12,
  },
  time: {
    fontSize: 42,
    fontWeight: '300',
    letterSpacing: -1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  label: {
    fontSize: 14,
    flexShrink: 1,
  },
  separator: {
    fontSize: 14,
  },
  days: {
    fontSize: 14,
  },
  challengeIcon: {
    marginLeft: 6,
  },
  wakeCheck: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 4,
  },
});
