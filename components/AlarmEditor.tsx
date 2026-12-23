import { MaterialIcons } from '@expo/vector-icons';
import { useHeaderHeight, useFocusEffect, useNavigation } from 'expo-router/react-navigation';
import { usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffectEvent, useLayoutEffect, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
// Note: ActionSheetIOS is used by handleDelete, Alert is used for QR/NFC "Coming Soon"

import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';
import { getSoundLabel } from '@/lib/sounds';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { useSoundSelectionStore } from '@/lib/stores/soundSelection';
import { DEFAULT_SETTINGS, type Alarm, type ChallengeLevel, type ChallengeType } from '@/lib/types';
import { count, formatRepeatDays } from '@/lib/utils/time';
import { FAB } from './FAB';
import { RepeatDaysPicker } from './RepeatDaysPicker';
import type { SelectOption } from './ui';
import { Select, Slider, Switch, TimePicker } from './ui';
import { useAccentColor } from './useAccentColor';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from './useColorScheme';

interface AlarmEditorProps {
  mode: 'create' | 'edit';
  alarmId?: string;
}

const SNOOZE_DURATION_OPTIONS: SelectOption[] = [1, 5, 10, 15, 20, 30].map((d) => ({
  value: String(d),
  label: count(d, 'minute'),
}));

const FADE_IN_OPTIONS: SelectOption[] = [
  { value: '0', label: 'Off' },
  { value: '10', label: '10 seconds' },
  { value: '30', label: '30 seconds' },
  { value: '60', label: '1 minute' },
  { value: '120', label: '2 minutes' },
];

const WAKE_CHECK_OPTIONS: SelectOption[] = [
  { value: '0', label: 'Off' },
  { value: '3', label: 'After 3 minutes' },
  { value: '5', label: 'After 5 minutes' },
  { value: '10', label: 'After 10 minutes' },
  { value: '15', label: 'After 15 minutes' },
];

/** An alarm must always be audible */
const MIN_VOLUME = 0.2;

const LEVEL_OPTIONS: SelectOption[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const CHALLENGE_OPTIONS: {
  type: ChallengeType | null;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { type: null, label: 'None', icon: 'alarm' },
  { type: 'math', label: 'Math Problems', icon: 'calculate' },
  { type: 'memory', label: 'Memory Game', icon: 'grid-view' },
  { type: 'qr', label: 'QR Code Scan', icon: 'qr-code' },
  { type: 'nfc', label: 'NFC Tag Scan', icon: 'nfc' },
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
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();
  const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

  const { alarms, createAlarm, updateAlarm, deleteAlarm } = useAlarmsStore();
  const { selectedSoundId, setSelectedSoundId } = useSoundSelectionStore();
  const existingAlarm = mode === 'edit' ? alarms.find((a) => a.id === alarmId) : undefined;

  const [form, setForm] = useState<AlarmForm>(() => initialForm(existingAlarm));
  const [savedForm] = useState(form);
  const update = useCallback(
    (changes: Partial<AlarmForm>) => setForm((current) => ({ ...current, ...changes })),
    []
  );
  // Alarms can hold several challenges, but the editor only offers one so far
  const challenge = form.challenges.at(0);

  const [showTimePicker, setShowTimePicker] = useState(Platform.OS === 'ios');

  // Read sound selection from store when returning from sound picker page
  useFocusEffect(
    useCallback(() => {
      if (selectedSoundId) {
        update({ soundId: selectedSoundId });
      }
    }, [selectedSoundId, update])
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

  const handleSave = () => {
    const alarmData = { ...form, label: form.label.trim() || 'Alarm' };
    if (mode === 'create') {
      createAlarm(alarmData);
    } else if (alarmId) {
      updateAlarm(alarmId, alarmData);
    }
    leave();
  };

  // Let the header buttons call the latest handlers without being rebuilt on every edit
  const onSavePress = useEffectEvent(handleSave);
  const onCancelPress = useEffectEvent(() => router.back());

  // Set up native header buttons
  useLayoutEffect(() => {
    if (isIOS26) {
      // iOS 26: Use native SF Symbol buttons with Liquid Glass effect
      navigation.setOptions({
        unstable_headerLeftItems: () => [
          {
            type: 'button',
            icon: { type: 'sfSymbol', name: 'xmark' },
            onPress: () => onCancelPress(),
          },
        ],
        unstable_headerRightItems: () => [
          {
            type: 'button',
            icon: { type: 'sfSymbol', name: 'checkmark' },
            variant: 'prominent',
            tintColor: accentColor,
            onPress: () => onSavePress(),
          },
        ],
      });
    } else if (Platform.OS === 'ios') {
      // Older iOS: Use text buttons
      navigation.setOptions({
        headerLeft: () => (
          <Pressable onPress={() => onCancelPress()} hitSlop={8}>
            <Text style={[styles.headerButtonText, { color: colors.tint }]}>Cancel</Text>
          </Pressable>
        ),
        headerRight: () => (
          <Pressable onPress={() => onSavePress()} hitSlop={8}>
            <Text
              style={[styles.headerButtonText, styles.headerButtonTextBold, { color: colors.tint }]}
            >
              Save
            </Text>
          </Pressable>
        ),
      });
    }
    // Android: No header buttons - uses default back arrow + FAB for save
  }, [navigation, isIOS26, accentColor, colors.tint]);

  const isSelected = (type: ChallengeType | null) => type === (challenge?.type ?? null);

  const selectChallenge = (type: ChallengeType | null) => {
    if (isSelected(type)) return;
    update({
      challenges: type ? [{ type, level: challenge?.level ?? 'easy', targetIds: [] }] : [],
    });
  };

  const handleDelete = () => {
    const doDelete = () => {
      if (alarmId) {
        deleteAlarm(alarmId);
        leave();
      }
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Delete Alarm'],
          destructiveButtonIndex: 1,
          cancelButtonIndex: 0,
          title: 'Are you sure you want to delete this alarm?',
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            doDelete();
          }
        }
      );
    } else {
      Alert.alert('Delete Alarm', 'Are you sure you want to delete this alarm?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  const insets = useSafeAreaInsets();

  const timeDate = new Date();
  timeDate.setHours(form.hour, form.minute, 0, 0);

  // Let iOS apply native Liquid Glass styling (don't override to transparent)
  const backgroundColor = colors.background;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.contentContainer,
          Platform.OS === 'ios' ? { paddingTop: headerHeight } : { paddingTop: 16 },
          Platform.OS === 'android' && { paddingBottom: 88 },
        ]}
      >
        {/* Time Picker */}
        <View style={styles.section}>
          {Platform.OS === 'android' && (
            <Pressable
              style={[styles.timeButton, { backgroundColor: colors.card }]}
              onPress={() => setShowTimePicker(true)}
            >
              <Text style={[styles.timeText, { color: colors.text }]}>
                {timeDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </Text>
            </Pressable>
          )}
          {showTimePicker && (
            <TimePicker
              initialDate={timeDate.toISOString()}
              onDateSelected={(date) => {
                if (Platform.OS === 'android') {
                  setShowTimePicker(false);
                }
                update({ hour: date.getHours(), minute: date.getMinutes() });
              }}
              onDismiss={() => setShowTimePicker(false)}
            />
          )}
        </View>

        {/* Label */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>LABEL</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card }]}>
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              value={form.label}
              onChangeText={(label) => update({ label })}
              placeholder="Alarm"
              placeholderTextColor={colors.secondaryText}
              returnKeyType="done"
            />
          </View>
        </View>

        {/* Repeat Days */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>REPEAT</Text>
          <RepeatDaysPicker
            selectedDays={form.repeatDays}
            onDaysChange={(repeatDays) => update({ repeatDays })}
          />
          <Text style={[styles.repeatSummary, { color: colors.secondaryText }]}>
            {formatRepeatDays(form.repeatDays, form.hour, form.minute) || 'Never repeats'}
          </Text>
        </View>

        {/* Sound */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>SOUND</Text>
          <Pressable
            style={[styles.row, { backgroundColor: colors.card }]}
            onPress={() => {
              setSelectedSoundId(form.soundId);
              router.push('/alarm/sound');
            }}
          >
            <Text style={[styles.rowLabel, { color: colors.text }]}>Alarm Sound</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowValue, { color: colors.secondaryText }]}>
                {getSoundLabel(form.soundId)}
              </Text>
              <MaterialIcons name="chevron-right" size={20} color={colors.secondaryText} />
            </View>
          </Pressable>
        </View>

        {/* Volume */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>
            VOLUME ({Math.round(form.volume * 100)}%)
          </Text>
          <View style={[styles.sliderContainer, { backgroundColor: colors.card }]}>
            <MaterialIcons name="volume-mute" size={20} color={colors.secondaryText} />
            <View style={styles.slider}>
              <Slider
                value={form.volume}
                min={MIN_VOLUME}
                step={0.05}
                onValueChange={(volume) => update({ volume: Math.round(volume * 20) / 20 })}
              />
            </View>
            <MaterialIcons name="volume-up" size={20} color={colors.secondaryText} />
          </View>
        </View>

        {/* Fade-in (Android does not support it yet) */}
        {Platform.OS === 'ios' && (
          <View style={styles.section}>
            <View style={[styles.groupedRows, { backgroundColor: colors.card }]}>
              <Select
                label="Fade In"
                title="Fade In"
                value={String(form.fadeInSeconds)}
                onValueChange={(value) => update({ fadeInSeconds: Number(value) })}
                options={FADE_IN_OPTIONS}
                fieldName="fadeIn"
              />
            </View>
          </View>
        )}

        {/* Snooze Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>SNOOZE</Text>
          <View style={[styles.groupedRows, { backgroundColor: colors.card }]}>
            <Select
              label="Duration"
              title="Snooze Duration"
              value={String(form.snoozeDurationMinutes)}
              onValueChange={(value) => update({ snoozeDurationMinutes: Number(value) })}
              options={SNOOZE_DURATION_OPTIONS}
              fieldName="snoozeDuration"
            />
          </View>
        </View>

        {/* Challenge Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>
            WAKE-UP CHALLENGE
          </Text>
          <View style={[styles.groupedRows, { backgroundColor: colors.card }]}>
            {CHALLENGE_OPTIONS.map((option, index) => (
              <View key={option.label}>
                {index > 0 && (
                  <View style={[styles.rowDivider, { backgroundColor: colors.separator }]} />
                )}
                <Pressable style={styles.row} onPress={() => selectChallenge(option.type)}>
                  <View style={styles.challengeOption}>
                    <MaterialIcons
                      name={option.icon}
                      size={22}
                      color={isSelected(option.type) ? accentColor : colors.secondaryText}
                    />
                    <Text style={[styles.rowLabel, { color: colors.text, marginLeft: 12 }]}>
                      {option.label}
                    </Text>
                  </View>
                  {isSelected(option.type) && (
                    <MaterialIcons name="check" size={22} color={accentColor} />
                  )}
                </Pressable>
              </View>
            ))}
          </View>
        </View>

        {/* Challenge Configuration */}
        {(challenge?.type === 'math' || challenge?.type === 'memory') && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>
              CHALLENGE SETTINGS
            </Text>
            <View style={[styles.groupedRows, { backgroundColor: colors.card }]}>
              <Select
                label="Level"
                title="Level"
                value={challenge.level}
                onValueChange={(value) =>
                  update({ challenges: [{ ...challenge, level: value as ChallengeLevel }] })
                }
                options={LEVEL_OPTIONS}
                fieldName="challengeLevel"
              />
            </View>
          </View>
        )}

        {(challenge?.type === 'qr' || challenge?.type === 'nfc') && (
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>
              {challenge.type === 'qr' ? 'QR CODE' : 'NFC TAG'} TARGETS
            </Text>
            <Pressable
              style={[styles.row, { backgroundColor: colors.card }]}
              onPress={() => {
                // TODO: Navigate to target picker
                Alert.alert(
                  'Coming Soon',
                  'Target selection will be available in a future update.'
                );
              }}
            >
              <Text style={[styles.rowLabel, { color: colors.text }]}>Select Targets</Text>
              <View style={styles.rowRight}>
                <Text style={[styles.rowValue, { color: colors.secondaryText }]}>
                  {challenge.targetIds.length > 0
                    ? `${challenge.targetIds.length} selected`
                    : 'None'}
                </Text>
                <MaterialIcons name="chevron-right" size={20} color={colors.secondaryText} />
              </View>
            </Pressable>
            <Text style={[styles.helperText, { color: colors.secondaryText }]}>
              {challenge.type === 'qr'
                ? 'Scan a QR code to dismiss the alarm'
                : 'Tap an NFC tag to dismiss the alarm'}
            </Text>
          </View>
        )}

        {/* Mute While Solving */}
        {challenge && (
          <View style={styles.section}>
            <View style={[styles.row, { backgroundColor: colors.card }]}>
              <View style={styles.switchLabelContainer}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>Mute While Solving</Text>
                <Text style={[styles.switchSubtitle, { color: colors.secondaryText }]}>
                  Silence alarm during challenge
                </Text>
              </View>
              <Switch
                value={form.muteWhileSolving}
                onValueChange={(muteWhileSolving) => update({ muteWhileSolving })}
              />
            </View>
          </View>
        )}

        {/* Wake-up check (Android does not support it yet) */}
        {Platform.OS === 'ios' && (
          <View style={styles.section}>
            <View style={[styles.groupedRows, { backgroundColor: colors.card }]}>
              <Select
                label="Wake-Up Check"
                title="Wake-Up Check"
                value={String(form.wakeCheckMinutes)}
                onValueChange={(value) => update({ wakeCheckMinutes: Number(value) })}
                options={WAKE_CHECK_OPTIONS}
                fieldName="wakeCheck"
              />
            </View>
            <Text style={[styles.helperText, { color: colors.secondaryText }]}>
              Rings again after the alarm to ask if you’re still awake
            </Text>
          </View>
        )}

        {/* Delete Button (edit mode only) */}
        {mode === 'edit' && (
          <View style={styles.section}>
            <Pressable
              style={[styles.deleteButton, { backgroundColor: colors.card }]}
              onPress={handleDelete}
            >
              <Text style={[styles.deleteButtonText, { color: colors.destructive }]}>
                Delete Alarm
              </Text>
            </Pressable>
          </View>
        )}

        {/* Bottom padding */}
        <View style={styles.bottomPadding} />
      </ScrollView>

      <FAB
        icon="check"
        style={{ position: 'absolute', right: 16, bottom: Math.max(insets.bottom, 16) + 16 }}
        onPress={handleSave}
        accessibilityLabel="Save alarm"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    // paddingTop is set dynamically using headerHeight
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  timeButton: {
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  timeText: {
    fontSize: 56,
    fontWeight: '300',
    letterSpacing: -2,
  },
  timePicker: {
    height: 180,
  },
  inputContainer: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  selectContainer: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  textInput: {
    fontSize: 17,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  repeatSummary: {
    fontSize: 13,
    marginTop: 8,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 10,
  },
  groupedRows: {
    borderRadius: 10,
    // Note: overflow: 'hidden' removed - causes @expo/ui Host layout bugs
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
  rowLabel: {
    fontSize: 17,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowValue: {
    fontSize: 17,
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 12,
  },
  slider: {
    flex: 1,
  },
  challengeOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switchLabelContainer: {
    flex: 1,
    marginRight: 12,
  },
  switchSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  helperText: {
    fontSize: 13,
    marginTop: 8,
    marginLeft: 4,
  },
  deleteButton: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 17,
    fontWeight: '400',
  },
  bottomPadding: {
    height: 40,
  },
  headerButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonFilled: {
    width: 36,
    height: 36,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonGlass: {
    width: 36,
    height: 36,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  headerButtonText: {
    fontSize: 17,
  },
  headerButtonTextBold: {
    fontWeight: '600',
  },
});
