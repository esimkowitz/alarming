import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN } from '@/constants/Layout';
import { useAlarm } from '@/lib/stores/alarms';
import { useSnoozesStore } from '@/lib/stores/snoozes';
import { formatSeconds } from '@/lib/utils/time';
import { nameOf } from '@/lib/types';
import { useColorScheme } from './useColorScheme';
import { useSecondsUntil } from './useSecondsUntil';

/** A row for each snoozed alarm, with a button to dismiss it before it rings again. */
export function SnoozedBanner() {
  const snoozes = useSnoozesStore((state) => state.snoozes);
  return snoozes.map((snooze) => <SnoozedRow key={snooze.alarmId} {...snooze} />);
}

function SnoozedRow({ alarmId, until }: { alarmId: string; until: number }) {
  const { wake } = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const alarm = useAlarm(alarmId);
  const dismiss = useSnoozesStore((state) => state.dismiss);
  const seconds = useSecondsUntil(until);
  if (!seconds) return null;

  const name = nameOf(alarm ?? { label: '' });
  return (
    <View
      style={[
        styles.row,
        { backgroundColor: wake.check, paddingRight: insets.right + PAGE_MARGIN },
      ]}
    >
      <View style={styles.text} accessible>
        <Text style={[styles.name, { color: wake.text }]} numberOfLines={1}>
          {name} · Snoozed
        </Text>
        <Text style={[styles.left, { color: wake.text }]}>
          Rings again in {formatSeconds(seconds)}
        </Text>
      </View>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: wake.button },
          pressed && styles.pressed,
        ]}
        onPress={() => void dismiss(alarmId).catch(console.error)}
        accessibilityRole="button"
        accessibilityLabel={`Dismiss ${name}`}
      >
        <Text style={[styles.title, { color: wake.buttonText }]} maxFontSizeMultiplier={1.4}>
          Dismiss
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingLeft: PAGE_MARGIN,
    paddingVertical: 14,
  },
  text: {
    flex: 1,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  left: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  button: {
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
});
