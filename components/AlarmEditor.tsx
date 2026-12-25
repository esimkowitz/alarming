import { useFocusEffect, useIsFocused, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { lacksCode } from '@/lib/challenges/scan';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import { useSettingsStore } from '@/lib/stores/settings';
import { useSoundChoiceStore } from '@/lib/stores/soundChoice';
import { useTargetsStore } from '@/lib/stores/targets';
import {
  alarmDefaults,
  NEW_ALARM,
  type Alarm,
  type AlarmForm,
  type ChallengeType,
} from '@/lib/types';
import { describeDays } from '@/lib/utils/nextAlarm';
import { MIN_VOLUME } from '@/lib/utils/volume';
import { AlarmRows } from './AlarmRows';
import { AlarmTime } from './AlarmTime';
import { ChallengeTiles } from './ChallengeTiles';
import { DeleteRow } from './DeleteRow';
import { HeaderButton } from './HeaderButton';
import { HeadlineInput } from './HeadlineInput';
import { RepeatDaysPicker } from './RepeatDaysPicker';
import { SettingRow } from './SettingRow';
import { Switch } from './ui';
import { checkCamera } from './useCameraAccess';
import { useColorScheme } from './useColorScheme';
import { useEditorTips } from './useEditorTips';
import { usePageLayout } from './usePageLayout';

interface AlarmEditorProps {
  /** Without one, the editor makes a new alarm */
  alarmId?: string;
}

function initialForm(alarm: Alarm | undefined): AlarmForm {
  if (alarm) {
    const { id, enabled, createdAt, updatedAt, ...form } = alarm;
    // The name of an alarm that was given none, so there is nothing to delete before typing one
    const label = form.label === NEW_ALARM.label ? '' : form.label;
    return { ...form, label, volume: Math.max(MIN_VOLUME, form.volume) };
  }
  return { ...NEW_ALARM, ...alarmDefaults(useSettingsStore.getState().settings), label: '' };
}

export function AlarmEditor({ alarmId }: AlarmEditorProps) {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const { insets, window, isWide, width, paddingTop } = usePageLayout();

  const { alarms, createAlarm, updateAlarm, deleteAlarm } = useAlarmsStore.getState();
  const [form, setForm] = useState(() => initialForm(alarms.find((a) => a.id === alarmId)));
  const [savedForm] = useState(form);
  const tips = useEditorTips(!alarmId, form.maxSnoozes > 0);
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
  /** Saved or deleted */
  const [isDone, setIsDone] = useState(false);
  const allowLeaving = usePreventRemove(
    Platform.OS === 'android' && hasUnsavedChanges && !isLeaving && !isDone,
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

  // Another alarm can ring while a question is open, and going back would then close its screen. So
  // this waits until the editor is in front.
  const leave = useEffectEvent(() => {
    allowLeaving();
    router.back();
  });
  const isFocused = useIsFocused();
  useEffect(() => {
    if (isDone && isFocused) leave();
  }, [isDone, isFocused]);

  const openChallenge = (type: ChallengeType) => {
    useChallengeChoiceStore.getState().open({ challenges: form.challenges });
    router.push({ pathname: '/alarm/challenge', params: { type } });
  };

  const isSaving = useRef(false);
  const save = async () => {
    // It can wait for an answer about the camera
    if (isSaving.current) return;

    const { targets } = useTargetsStore.getState();
    const unfinished = form.challenges.find((challenge) => lacksCode(challenge, targets));
    if (unfinished) {
      const thing = unfinished.type === 'nfc' ? 'tag' : 'code';
      Alert.alert(`This alarm has no ${thing}`, `Choose the ${thing} that stops it first.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: `Choose a ${thing}`, onPress: () => openChallenge(unfinished.type) },
      ]);
      return;
    }

    isSaving.current = true;
    const needsCamera = form.challenges.some(({ type }) => type === 'qr');
    const goOn = !needsCamera || (await checkCamera());
    isSaving.current = false;
    if (!goOn) return;

    const alarmData = { ...form, label: form.label.trim() || NEW_ALARM.label };
    if (alarmId) {
      updateAlarm(alarmId, alarmData);
    } else {
      createAlarm(alarmData);
      tips.finish();
    }
    setIsDone(true);
  };

  const confirmDelete = (id: string) => {
    Alert.alert('Delete this alarm?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteAlarm(id);
          setIsDone(true);
        },
      },
    ]);
  };

  const when = (
    <View style={{ width }} onLayout={tips.measure('when')}>
      <View style={styles.title}>
        <HeadlineInput
          size={32}
          style={styles.name}
          value={form.label}
          onChangeText={(label) => update({ label })}
          placeholder={alarmId ? NEW_ALARM.label : 'New alarm'}
          // As strong as a name, as it is the title of the page until there is one
          placeholderTextColor={colors.text}
        />
      </View>
      <View onLayout={tips.measure('time')}>
        <AlarmTime hour={form.hour} minute={form.minute} onChange={update} width={width} />
      </View>
      <View onLayout={tips.measure('days')} style={styles.days}>
        <RepeatDaysPicker
          selectedDays={form.repeatDays}
          onDaysChange={(repeatDays) => update({ repeatDays })}
        />
      </View>
      <View style={styles.days}>
        {/* Always there and always as high, so that choosing a day never moves what is below */}
        <View style={[styles.summary, { height: 24 * window.fontScale }]}>
          <Text
            style={[styles.summaryText, { color: colors.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            Rings {form.repeatDays.length === 0 && 'once, '}
            {/* oxlint-disable-next-line react/purity -- the day it rings depends on the time now */}
            {describeDays({ ...form, enabled: true }, new Date())}
          </Text>
        </View>
      </View>
      <View style={styles.challenges} onLayout={tips.measure('stop')}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
          To stop it, first
        </Text>
        <ChallengeTiles
          challenges={form.challenges}
          onOpen={openChallenge}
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
    <View style={[styles.rows, { width }]} onLayout={tips.measure('how')}>
      <AlarmRows
        values={form}
        onChange={update}
        onOpenSound={() => {
          useSoundChoiceStore.getState().open({ soundId: form.soundId, volume: form.volume });
          router.push('/alarm/sound');
        }}
        onVolumeLayout={tips.measure('volume')}
      />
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
        {...tips.scrollProps}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          isWide && styles.wide,
          {
            paddingTop: Platform.OS === 'ios' && insets.right > 0 ? insets.top + 12 : paddingTop,
            paddingRight: insets.right,
            paddingBottom: insets.bottom + 24,
            minHeight: tips.pageHeight,
          },
        ]}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        {when}
        {how}
        {tips.onPage}
      </ScrollView>
      {tips.overPage}
    </>
  );
}

const styles = StyleSheet.create({
  wide: {
    flexDirection: 'row',
  },
  title: {
    paddingHorizontal: 24,
  },
  name: {
    textAlign: 'center',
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
  switch: {
    marginLeft: 'auto',
  },
});
