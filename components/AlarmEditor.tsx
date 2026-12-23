import { MaterialIcons } from '@expo/vector-icons';
import { useHeaderHeight } from '@react-navigation/elements';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
import {
  DEFAULT_SETTINGS,
  type Challenge,
  type ChallengeLevel,
  type ChallengeType,
} from '@/lib/types';
import { formatRepeatDays } from '@/lib/utils/time';
import { DiscardDialog } from './DiscardDialog';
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
  label: `${d} minutes`,
}));

const MAX_SNOOZES_OPTIONS: SelectOption[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
  value: String(n),
  label: n === 0 ? 'No snoozing' : `${n} time${n > 1 ? 's' : ''}`,
}));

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
  const existingAlarm = mode === 'edit' ? alarms.find((a) => a.id === alarmId) : null;

  // Form state
  const [hour, setHour] = useState(existingAlarm?.hour ?? 7);
  const [minute, setMinute] = useState(existingAlarm?.minute ?? 0);
  const [label, setLabel] = useState(existingAlarm?.label ?? '');
  const [repeatDays, setRepeatDays] = useState<number[]>(existingAlarm?.repeatDays ?? []);
  const [soundId, setSoundId] = useState(existingAlarm?.soundId ?? DEFAULT_SETTINGS.defaultSoundId);
  const [volume, setVolume] = useState(existingAlarm?.volume ?? DEFAULT_SETTINGS.defaultVolume);
  const [snoozeDurationMinutes, setSnoozeDurationMinutes] = useState(
    existingAlarm?.snoozeDurationMinutes ?? DEFAULT_SETTINGS.defaultSnoozeDurationMinutes
  );
  const [maxSnoozes, setMaxSnoozes] = useState(
    existingAlarm?.maxSnoozes ?? DEFAULT_SETTINGS.defaultMaxSnoozes
  );
  const [challenges, setChallenges] = useState<Challenge[]>(
    existingAlarm?.challenges ?? DEFAULT_SETTINGS.defaultChallenges
  );
  // Alarms can hold several challenges, but the editor only offers one so far
  const challenge = challenges.at(0);
  const [muteWhileSolving, setMuteWhileSolving] = useState(
    existingAlarm?.muteWhileSolving ?? DEFAULT_SETTINGS.defaultMuteWhileSolving
  );

  // Time picker state
  const [showTimePicker, setShowTimePicker] = useState(Platform.OS === 'ios');
  // Read sound selection from store when returning from sound picker page
  useFocusEffect(
    useCallback(() => {
      if (selectedSoundId) {
        setSoundId(selectedSoundId);
      }
    }, [selectedSoundId])
  );

  // Discard confirmation dialog state (Android only)
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const pendingNavigationAction = useRef<any>(null);

  // Use refs to hold current form values so header button callbacks stay stable
  const formValuesRef = useRef({
    hour,
    minute,
    label,
    repeatDays,
    soundId,
    volume,
    snoozeDurationMinutes,
    maxSnoozes,
    challenges,
    muteWhileSolving,
  });
  formValuesRef.current = {
    hour,
    minute,
    label,
    repeatDays,
    soundId,
    volume,
    snoozeDurationMinutes,
    maxSnoozes,
    challenges,
    muteWhileSolving,
  };

  // Capture initial values for change detection (Android back confirmation)
  // Use existingAlarm directly to avoid race condition with async store loading
  const initialValuesRef = useRef<{
    hour: number;
    minute: number;
    label: string;
    repeatDays: number[];
    soundId: string;
    volume: number;
    snoozeDurationMinutes: number;
    maxSnoozes: number;
    challenges: Challenge[];
    muteWhileSolving: boolean;
  } | null>(null);

  // Update initial values when existingAlarm loads (only once)
  if (mode === 'edit' && existingAlarm && !initialValuesRef.current) {
    initialValuesRef.current = {
      hour: existingAlarm.hour,
      minute: existingAlarm.minute,
      label: existingAlarm.label,
      repeatDays: existingAlarm.repeatDays,
      soundId: existingAlarm.soundId,
      volume: existingAlarm.volume,
      snoozeDurationMinutes: existingAlarm.snoozeDurationMinutes,
      maxSnoozes: existingAlarm.maxSnoozes,
      challenges: existingAlarm.challenges,
      muteWhileSolving: existingAlarm.muteWhileSolving,
    };
  }

  // Track whether save was triggered (to skip confirmation on save)
  const savedRef = useRef(false);

  const hasUnsavedChanges = useCallback(() => {
    if (savedRef.current) return false; // Don't prompt after saving
    if (mode === 'create') return true; // New alarm always prompts on back

    const c = formValuesRef.current;
    const i = initialValuesRef.current;
    // If initial values haven't loaded yet, don't prompt
    if (!i) return false;

    return (
      c.hour !== i.hour ||
      c.minute !== i.minute ||
      c.label !== i.label ||
      c.soundId !== i.soundId ||
      c.volume !== i.volume ||
      c.snoozeDurationMinutes !== i.snoozeDurationMinutes ||
      c.maxSnoozes !== i.maxSnoozes ||
      c.muteWhileSolving !== i.muteWhileSolving ||
      JSON.stringify(c.repeatDays) !== JSON.stringify(i.repeatDays) ||
      JSON.stringify(c.challenges) !== JSON.stringify(i.challenges)
    );
  }, [mode]);

  const handleSave = useRef(() => {
    const v = formValuesRef.current;
    const alarmData = {
      hour: v.hour,
      minute: v.minute,
      label: v.label.trim() || 'Alarm',
      repeatDays: v.repeatDays,
      soundId: v.soundId,
      volume: v.volume,
      snoozeDurationMinutes: v.snoozeDurationMinutes,
      maxSnoozes: v.maxSnoozes,
      challenges: v.challenges,
      muteWhileSolving: v.muteWhileSolving,
    };

    if (mode === 'create') {
      createAlarm(alarmData);
    } else if (alarmId) {
      updateAlarm(alarmId, alarmData);
    }
    savedRef.current = true;
    router.back();
  }).current;

  const handleCancel = useRef(() => {
    router.back();
  }).current;

  // Android: Confirm discard on back if changes exist
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!hasUnsavedChanges()) return;

      e.preventDefault();
      pendingNavigationAction.current = e.data.action;
      setDiscardDialogVisible(true);
    });

    return unsubscribe;
  }, [navigation, hasUnsavedChanges]);

  const handleDiscardConfirm = () => {
    setDiscardDialogVisible(false);
    if (pendingNavigationAction.current) {
      navigation.dispatch(pendingNavigationAction.current);
    }
  };

  // Set up native header buttons
  useLayoutEffect(() => {
    if (isIOS26) {
      // iOS 26: Use native SF Symbol buttons with Liquid Glass effect
      navigation.setOptions({
        unstable_headerLeftItems: () => [
          {
            type: 'button',
            icon: { type: 'sfSymbol', name: 'xmark' },
            onPress: handleCancel,
          },
        ],
        unstable_headerRightItems: () => [
          {
            type: 'button',
            icon: { type: 'sfSymbol', name: 'checkmark' },
            variant: 'prominent',
            tintColor: accentColor,
            onPress: handleSave,
          },
        ],
      });
    } else if (Platform.OS === 'ios') {
      // Older iOS: Use text buttons
      navigation.setOptions({
        headerLeft: () => (
          <Pressable onPress={handleCancel} hitSlop={8}>
            <Text style={[styles.headerButtonText, { color: colors.tint }]}>Cancel</Text>
          </Pressable>
        ),
        headerRight: () => (
          <Pressable onPress={handleSave} hitSlop={8}>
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
  }, [navigation, isIOS26, accentColor, colors.tint, handleSave, handleCancel]);

  const isSelected = (type: ChallengeType | null) => type === (challenge?.type ?? null);

  const selectChallenge = (type: ChallengeType | null) => {
    if (isSelected(type)) return;
    setChallenges(type ? [{ type, level: challenge?.level ?? 'easy', targetIds: [] }] : []);
  };

  const handleDelete = () => {
    const doDelete = () => {
      if (alarmId) {
        deleteAlarm(alarmId);
        router.back();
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
  timeDate.setHours(hour, minute, 0, 0);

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
                setHour(date.getHours());
                setMinute(date.getMinutes());
              }}
            />
          )}
        </View>

        {/* Label */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>LABEL</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card }]}>
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              value={label}
              onChangeText={setLabel}
              placeholder="Alarm"
              placeholderTextColor={colors.secondaryText}
              returnKeyType="done"
            />
          </View>
        </View>

        {/* Repeat Days */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>REPEAT</Text>
          <RepeatDaysPicker selectedDays={repeatDays} onDaysChange={setRepeatDays} />
          <Text style={[styles.repeatSummary, { color: colors.secondaryText }]}>
            {formatRepeatDays(repeatDays, hour, minute) || 'Never repeats'}
          </Text>
        </View>

        {/* Sound */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>SOUND</Text>
          <Pressable
            style={[styles.row, { backgroundColor: colors.card }]}
            onPress={() => {
              setSelectedSoundId(soundId);
              router.push('/alarm/sound');
            }}
          >
            <Text style={[styles.rowLabel, { color: colors.text }]}>Alarm Sound</Text>
            <View style={styles.rowRight}>
              <Text style={[styles.rowValue, { color: colors.secondaryText }]}>
                {getSoundLabel(soundId)}
              </Text>
              <MaterialIcons name="chevron-right" size={20} color={colors.secondaryText} />
            </View>
          </Pressable>
        </View>

        {/* Volume */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>
            VOLUME ({Math.round(volume * 100)}%)
          </Text>
          <View style={[styles.sliderContainer, { backgroundColor: colors.card }]}>
            <MaterialIcons name="volume-mute" size={20} color={colors.secondaryText} />
            <View style={styles.slider}>
              <Slider value={volume} onValueChange={setVolume} />
            </View>
            <MaterialIcons name="volume-up" size={20} color={colors.secondaryText} />
          </View>
        </View>

        {/* Snooze Settings */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.secondaryText }]}>SNOOZE</Text>
          <View style={[styles.groupedRows, { backgroundColor: colors.card }]}>
            <Select
              label="Duration"
              title="Snooze Duration"
              value={String(snoozeDurationMinutes)}
              onValueChange={(value) => setSnoozeDurationMinutes(Number(value))}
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
                  setChallenges([{ ...challenge, level: value as ChallengeLevel }])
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
              <Switch value={muteWhileSolving} onValueChange={setMuteWhileSolving} />
            </View>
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

      <DiscardDialog
        visible={discardDialogVisible}
        onDismiss={() => setDiscardDialogVisible(false)}
        onConfirm={handleDiscardConfirm}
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
