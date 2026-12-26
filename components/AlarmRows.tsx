import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { getSoundLabel } from '@/lib/sounds';
import type { AlarmDefaults } from '@/lib/types';
import { count } from '@/lib/utils/time';
import { SettingRow } from './SettingRow';
import { Select, Switch, type MenuOption } from './ui';
import { VolumeRow } from './VolumeRow';

const SNOOZE_DURATION_OPTIONS: MenuOption[] = [1, 5, 10, 15, 20, 30].map((d) => ({
  value: String(d),
  label: count(d, 'minute'),
}));

const FADE_IN_OPTIONS: MenuOption[] = [
  { value: '0', label: 'Off' },
  { value: '10', label: '10 seconds' },
  { value: '30', label: '30 seconds' },
  { value: '60', label: '1 minute' },
  { value: '120', label: '2 minutes' },
];

const WAKE_CHECK_OPTIONS: MenuOption[] = [
  { value: '0', label: 'Off' },
  ...[3, 5, 10, 15].map((d) => ({ value: String(d), label: `After ${d} min` })),
];

const SNOOZE_LIMIT_OPTIONS: MenuOption[] = [
  { value: '0', label: 'No snoozing' },
  ...[1, 2, 3, 5, 10].map((times) => ({ value: String(times), label: count(times, 'time') })),
];

interface AlarmRowsProps {
  values: AlarmDefaults;
  onChange: (changes: Partial<AlarmDefaults>) => void;
  onOpenSound: () => void;
  onVolumeLayout?: (event: LayoutChangeEvent) => void;
  /** Off for an alarm without a challenge, which has nothing to be silent for */
  showsSilence: boolean;
}

/** How an alarm rings. The same for one alarm and for what new ones start with. */
export function AlarmRows({
  values,
  onChange,
  onOpenSound,
  onVolumeLayout,
  showsSilence,
}: AlarmRowsProps) {
  return (
    <>
      <SettingRow
        label="Sound"
        value={getSoundLabel(values.soundId)}
        opens="screen"
        onPress={onOpenSound}
      />
      <View onLayout={onVolumeLayout}>
        <VolumeRow volume={values.volume} onChange={(volume) => onChange({ volume })} />
      </View>
      <Select
        label="Fade in"
        value={String(values.fadeInSeconds)}
        onValueChange={(value) => onChange({ fadeInSeconds: Number(value) })}
        options={FADE_IN_OPTIONS}
      />
      <Select
        label="Snooze"
        value={String(values.snoozeDurationMinutes)}
        onValueChange={(value) => onChange({ snoozeDurationMinutes: Number(value) })}
        options={SNOOZE_DURATION_OPTIONS}
      />
      <Select
        label="Snooze limit"
        value={String(values.maxSnoozes)}
        onValueChange={(value) => onChange({ maxSnoozes: Number(value) })}
        options={SNOOZE_LIMIT_OPTIONS}
      />
      <Select
        label="Check I stayed up"
        value={String(values.wakeCheckMinutes)}
        onValueChange={(value) => onChange({ wakeCheckMinutes: Number(value) })}
        options={WAKE_CHECK_OPTIONS}
      />
      {/* It comes and goes with the challenge, so it is last, where it moves nothing else */}
      {showsSilence && (
        <SettingRow label="Silent while solving">
          <View style={styles.switch}>
            <Switch
              value={values.muteWhileSolving}
              onValueChange={(muteWhileSolving) => onChange({ muteWhileSolving })}
              accessibilityLabel="Silent while solving"
            />
          </View>
        </SettingRow>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  switch: {
    marginLeft: 'auto',
  },
});
