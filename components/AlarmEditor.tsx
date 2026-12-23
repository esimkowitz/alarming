import { useFocusEffect, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { getSoundLabel } from '@/lib/sounds';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import { useSoundChoiceStore } from '@/lib/stores/soundChoice';
import { NEW_ALARM, type Alarm, type AlarmForm } from '@/lib/types';
import { describeDays } from '@/lib/utils/nextAlarm';
import { count } from '@/lib/utils/time';
import { AlarmTime } from './AlarmTime';
import { ChallengeTiles } from './ChallengeTiles';
import { DeleteRow } from './DeleteRow';
import { HeaderButton } from './HeaderButton';
import { RepeatDaysPicker } from './RepeatDaysPicker';
import { SettingRow } from './SettingRow';
import { Select, Switch, type MenuOption } from './ui';
import { checkCamera } from './useCameraAccess';
import { useColorScheme } from './useColorScheme';
import { usePageLayout } from './usePageLayout';
import { MIN_VOLUME, VolumeRow } from './VolumeRow';

interface AlarmEditorProps {
  /** Without one, the editor makes a new alarm */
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

function initialForm(alarm: Alarm | undefined): AlarmForm {
  if (alarm) {
    const { id, enabled, createdAt, updatedAt, ...form } = alarm;
    return { ...form, volume: Math.max(MIN_VOLUME, form.volume) };
  }
  return { ...NEW_ALARM, label: '' };
}

export function AlarmEditor({ alarmId }: AlarmEditorProps) {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const { insets, window, isWide, width, paddingTop } = usePageLayout();

  const { alarms, createAlarm, updateAlarm, deleteAlarm } = useAlarmsStore.getState();
  const [form, setForm] = useState(() => initialForm(alarms.find((a) => a.id === alarmId)));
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
  const hasUnsavedChanges = !alarmId || JSON.stringify(form) !== JSON.stringify(savedForm);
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

  const isSaving = useRef(false);
  const save = async () => {
    // It can wait for an answer about the camera
    if (isSaving.current) return;
    isSaving.current = true;
    const needsCamera = form.challenges.some(({ type }) => type === 'qr');
    const goOn = !needsCamera || (await checkCamera());
    isSaving.current = false;
    if (!goOn) return;

    const alarmData = { ...form, label: form.label.trim() || 'Alarm' };
    if (alarmId) {
      updateAlarm(alarmId, alarmData);
    } else {
      createAlarm(alarmData);
    }
    leave();
  };

  const confirmDelete = (id: string) => {
    Alert.alert('Delete this alarm?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteAlarm(id);
          leave();
        },
      },
    ]);
  };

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
      {alarmId && <DeleteRow title="Delete alarm" onPress={() => confirmDelete(alarmId)} />}
    </View>
  );

  return (
    <>
      <HeaderButton title="Cancel" onPress={() => router.back()} />
      <HeaderButton title="Save" onPress={save} />
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          isWide && styles.wide,
          {
            paddingTop: Platform.OS === 'ios' && insets.right > 0 ? insets.top + 12 : paddingTop,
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
});
