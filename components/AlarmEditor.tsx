import { Stack, usePreventRemove, useRouter } from 'expo-router';
import { useFocusEffect, useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors, { Brand } from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { getSoundLabel } from '@/lib/sounds';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import { useSoundChoiceStore } from '@/lib/stores/soundChoice';
import { DEFAULT_SETTINGS, type Alarm } from '@/lib/types';
import { describeDays } from '@/lib/utils/nextAlarm';
import { count } from '@/lib/utils/time';
import { AlarmTime } from './AlarmTime';
import { ChallengeTiles } from './ChallengeTiles';
import { RepeatDaysPicker } from './RepeatDaysPicker';
import { SettingRow } from './SettingRow';
import { Select, Switch, type MenuOption } from './ui';
import { useColorScheme } from './useColorScheme';
import { MIN_VOLUME, VolumeRow } from './VolumeRow';

interface AlarmEditorProps {
  mode: 'create' | 'edit';
  alarmId?: string;
}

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

/** The parts of an alarm the editor can change. */
type AlarmForm = Omit<Alarm, 'id' | 'enabled' | 'createdAt' | 'updatedAt'>;

function initialForm(alarm: Alarm | undefined): AlarmForm {
  if (alarm) {
    const { id, enabled, createdAt, updatedAt, ...form } = alarm;
    return { ...form, volume: Math.max(MIN_VOLUME, form.volume) };
  }
  return {
    hour: 7,
    minute: 0,
    label: '',
    repeatDays: [],
    soundId: DEFAULT_SETTINGS.defaultSoundId,
    volume: DEFAULT_SETTINGS.defaultVolume,
    fadeInSeconds: DEFAULT_SETTINGS.defaultFadeInSeconds,
    snoozeDurationMinutes: DEFAULT_SETTINGS.defaultSnoozeDurationMinutes,
    maxSnoozes: DEFAULT_SETTINGS.defaultMaxSnoozes,
    challenges: DEFAULT_SETTINGS.defaultChallenges,
    wakeCheckMinutes: DEFAULT_SETTINGS.defaultWakeCheckMinutes,
    muteWhileSolving: DEFAULT_SETTINGS.defaultMuteWhileSolving,
  };
}

export function AlarmEditor({ mode, alarmId }: AlarmEditorProps) {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();

  const { alarms, createAlarm, updateAlarm, deleteAlarm } = useAlarmsStore();
  const existingAlarm = mode === 'edit' ? alarms.find((a) => a.id === alarmId) : undefined;

  const [form, setForm] = useState<AlarmForm>(() => initialForm(existingAlarm));
  const [savedForm] = useState(form);
  const update = useCallback(
    (changes: Partial<AlarmForm>) => setForm((current) => ({ ...current, ...changes })),
    []
  );

  // Coming back from the sound list or from choosing challenges
  useFocusEffect(
    useCallback(() => {
      const choice = useSoundChoiceStore.getState().take();
      if (choice) update(choice);
      const chosen = useChallengeChoiceStore.getState().take();
      if (chosen) update(chosen);
    }, [update])
  );
  // An alarm can ring and close the editor while one of those is open
  useEffect(
    () => () => {
      useSoundChoiceStore.getState().take();
      useChallengeChoiceStore.getState().take();
    },
    []
  );

  // Android: confirm before discarding changes. iOS closes with an explicit button instead.
  const hasUnsavedChanges = mode === 'create' || JSON.stringify(form) !== JSON.stringify(savedForm);
  const [isLeaving, setIsLeaving] = useState(false);
  const allowLeaving = usePreventRemove(
    Platform.OS === 'android' && hasUnsavedChanges && !isLeaving,
    ({ repeat }) => {
      Alert.alert('Discard changes?', 'Your changes to this alarm will be lost.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            setIsLeaving(true);
            repeat();
          },
        },
      ]);
    }
  );

  const leave = () => {
    setIsLeaving(true);
    allowLeaving();
    router.back();
  };

  const save = () => {
    const alarmData = { ...form, label: form.label.trim() || 'Alarm' };
    if (mode === 'create') {
      createAlarm(alarmData);
    } else if (alarmId) {
      updateAlarm(alarmId, alarmData);
    }
    leave();
  };

  const confirmDelete = () => {
    Alert.alert('Delete this alarm?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (alarmId) deleteAlarm(alarmId);
          leave();
        },
      },
    ]);
  };

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo
  const isWide = window.width > window.height;
  const width = (window.width - insets.right) / (isWide ? 2 : 1);
  const hasSideColumn = insets.right > 0;

  const when = (
    <View style={{ width }}>
      <AlarmTime hour={form.hour} minute={form.minute} onChange={update} width={width} />
      <View style={styles.days}>
        <RepeatDaysPicker
          selectedDays={form.repeatDays}
          onDaysChange={(repeatDays) => update({ repeatDays })}
        />
        {/* Always there and always as high, so that choosing a day never moves what is below */}
        <View style={[styles.summary, { height: 24 * window.fontScale }]}>
          <Text
            style={[styles.summaryText, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            Rings {form.repeatDays.length === 0 && 'once, '}
            {describeDays({ ...form, enabled: true }, new Date())}
          </Text>
        </View>
      </View>
      <View style={styles.challenges}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
          To stop it, first
        </Text>
        <ChallengeTiles
          challenges={form.challenges}
          onOpen={(type) => {
            useChallengeChoiceStore.getState().open({ challenges: form.challenges });
            router.push({ pathname: '/alarm/challenge', params: { type } });
          }}
          onAdd={() => {
            useChallengeChoiceStore.getState().open({ challenges: form.challenges });
            router.push('/alarm/challenges');
          }}
          width={width - 2 * styles.challenges.paddingHorizontal}
        />
      </View>
    </View>
  );

  const how = (
    <View style={[styles.rows, { width }]}>
      <SettingRow label="Name">
        <TextInput
          style={[styles.name, { color: colors.text }]}
          value={form.label}
          onChangeText={(label) => update({ label })}
          placeholder="Alarm"
          placeholderTextColor={colors.secondaryText}
          returnKeyType="done"
          accessibilityLabel="Name"
        />
      </SettingRow>
      <SettingRow
        label="Sound"
        value={getSoundLabel(form.soundId)}
        opens="screen"
        onPress={() => {
          useSoundChoiceStore.getState().open({ soundId: form.soundId, volume: form.volume });
          router.push('/alarm/sound');
        }}
      />
      <VolumeRow volume={form.volume} onChange={(volume) => update({ volume })} />
      {/* Android does not support fading in or the wake-up check yet */}
      {Platform.OS === 'ios' && (
        <Select
          label="Fade in"
          value={String(form.fadeInSeconds)}
          onValueChange={(value) => update({ fadeInSeconds: Number(value) })}
          options={FADE_IN_OPTIONS}
        />
      )}
      <Select
        label="Snooze"
        value={String(form.snoozeDurationMinutes)}
        onValueChange={(value) => update({ snoozeDurationMinutes: Number(value) })}
        options={SNOOZE_DURATION_OPTIONS}
      />
      {Platform.OS === 'ios' && (
        <Select
          label="Check I stayed up"
          value={String(form.wakeCheckMinutes)}
          onValueChange={(value) => update({ wakeCheckMinutes: Number(value) })}
          options={WAKE_CHECK_OPTIONS}
        />
      )}
      {/* It comes and goes with the challenge, so it is last, where it moves nothing else */}
      {form.challenges.length > 0 && (
        <SettingRow label="Silent while solving">
          <View style={styles.switch}>
            <Switch
              value={form.muteWhileSolving}
              onValueChange={(muteWhileSolving) => update({ muteWhileSolving })}
              accessibilityLabel="Silent while solving"
            />
          </View>
        </SettingRow>
      )}
      {mode === 'edit' && (
        <Pressable
          style={({ pressed }) => [
            styles.delete,
            { borderTopColor: colors.separator },
            pressed && styles.pressed,
          ]}
          onPress={confirmDelete}
          accessibilityRole="button"
        >
          <Text style={[styles.deleteText, { color: colors.destructive }]}>Delete alarm</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <>
      {Platform.OS === 'ios' ? (
        <>
          {/* Words where there is room, and symbols in the narrow column of an iPhone Duo */}
          <Stack.Toolbar placement="left">
            <Stack.Toolbar.Button
              icon={hasSideColumn ? 'xmark' : undefined}
              onPress={() => router.back()}
              accessibilityLabel="Cancel"
            >
              Cancel
            </Stack.Toolbar.Button>
          </Stack.Toolbar>
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button
              icon={hasSideColumn ? 'checkmark' : undefined}
              variant={hasSideColumn ? 'prominent' : 'done'}
              tintColor={hasSideColumn ? Brand.red : Brand.deepRed}
              onPress={save}
              accessibilityLabel="Save"
            >
              Save
            </Stack.Toolbar.Button>
          </Stack.Toolbar>
        </>
      ) : (
        <Stack.Screen
          options={{
            headerRight: () => (
              <Pressable
                style={({ pressed }) => [styles.save, pressed && styles.pressed]}
                onPress={save}
                accessibilityRole="button"
              >
                <Text style={[styles.saveText, { color: colors.tint }]}>Save</Text>
              </Pressable>
            ),
          }}
        />
      )}
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          isWide && styles.wide,
          {
            paddingTop:
              Platform.OS === 'ios' ? (hasSideColumn ? insets.top + 12 : headerHeight) : 0,
            paddingRight: insets.right,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        {when}
        {how}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  wide: {
    flexDirection: 'row',
  },
  days: {
    paddingHorizontal: 20,
  },
  summary: {
    justifyContent: 'center',
    marginTop: 10,
  },
  summaryText: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    textAlign: 'center',
  },
  challenges: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 14,
  },
  heading: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 27,
    marginBottom: 8,
  },
  rows: {
    paddingHorizontal: 24,
  },
  name: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 17,
    paddingVertical: 8,
    textAlign: 'right',
  },
  switch: {
    marginLeft: 'auto',
  },
  delete: {
    minHeight: 50,
    justifyContent: 'center',
    borderTopWidth: 2,
  },
  deleteText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
  save: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  saveText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
