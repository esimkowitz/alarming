import { Host, Picker, TextField } from '@expo/ui/swift-ui';
import { useHeaderHeight } from '@react-navigation/elements';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  Text,
  useColorScheme,
  ScrollView,
} from 'react-native';
import Colors from '@/constants/Colors';
import { FAB } from '@/components/FAB';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { isIOS26OrLater } from '@/lib/ios';
import { useAccentColor } from '@/components/useAccentColor';
import { TimePicker } from '@/components/ui';

const OPTIONS = ['5 minutes', '10 minutes', '15 minutes'];
const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

interface AlarmEditorTestProps {
  mode: 'create' | 'edit';
  alarmId?: string;
}

// Test: Add props like AlarmEditor
export function AlarmEditorTest({ mode, alarmId }: AlarmEditorTestProps) {
  const router = useRouter();
  const navigation = useNavigation();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Test: Add Zustand store like AlarmEditor - including the find() call
  const { alarms, createAlarm, updateAlarm, deleteAlarm } = useAlarmsStore();
  const existingAlarm = mode === 'edit' ? alarms.find((a) => a.id === alarmId) : null;

  // Test: Add multiple state variables like AlarmEditor - derive from existingAlarm
  const [hour, setHour] = useState(existingAlarm?.hour ?? 7);
  const [minute, setMinute] = useState(existingAlarm?.minute ?? 0);
  const [label, setLabel] = useState(existingAlarm?.label ?? '');
  const [volume, setVolume] = useState(existingAlarm?.volume ?? 0.8);

  // Test: Add refs like AlarmEditor
  const formValuesRef = useRef({ hour, minute, label, volume });
  formValuesRef.current = { hour, minute, label, volume };
  const savedRef = useRef(false);

  // Test: Add useFocusEffect like AlarmEditor
  useFocusEffect(
    useCallback(() => {
      console.log('Screen focused');
    }, [])
  );

  // Test: Add useEffect for navigation listener like AlarmEditor
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      console.log('beforeRemove', e);
    });

    return unsubscribe;
  }, [navigation]);

  const handleSave = useRef(() => {
    console.log('save');
    router.back();
  }).current;

  const handleCancel = useRef(() => {
    router.back();
  }).current;

  // Test: Add useLayoutEffect with navigation.setOptions like AlarmEditor
  useLayoutEffect(() => {
    if (isIOS26) {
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
      navigation.setOptions({
        headerLeft: () => (
          <Pressable onPress={handleCancel} hitSlop={8}>
            <Text style={{ fontSize: 17, color: colors.tint }}>Cancel</Text>
          </Pressable>
        ),
        headerRight: () => (
          <Pressable onPress={handleSave} hitSlop={8}>
            <Text style={{ fontSize: 17, fontWeight: '600', color: colors.tint }}>Save</Text>
          </Pressable>
        ),
      });
    }
  }, [navigation, accentColor, colors.tint, handleSave, handleCancel]);

  // Test: Add TimePicker like AlarmEditor
  const timeDate = new Date();
  timeDate.setHours(hour, minute, 0, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingTop: headerHeight }}>
        {/* Time Picker section like AlarmEditor */}
        <View style={styles.section}>
          <TimePicker
            initialDate={timeDate.toISOString()}
            onDateSelected={(date) => {
              setHour(date.getHours());
              setMinute(date.getMinutes());
            }}
          />
        </View>

        {/* TEST: Using @expo/ui TextField instead of RN TextInput */}
        <View style={{ paddingHorizontal: 16 }}>
          <Host style={{ minHeight: 44 }} colorScheme={colorScheme}>
            <TextField defaultValue={label} onChangeText={setLabel} placeholder="Alarm label" />
          </Host>
        </View>

        {/* Picker - minimal */}
        <View
          style={{
            padding: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={{ fontSize: 17, color: colors.text }}>Duration</Text>
          <Host matchContents colorScheme={colorScheme}>
            <Picker
              options={OPTIONS}
              selectedIndex={selectedIndex}
              onOptionSelected={(e) => setSelectedIndex(e.nativeEvent.index)}
              variant="menu"
            />
          </Host>
        </View>
      </ScrollView>
      <FAB
        icon="check"
        style={{ position: 'absolute', right: 16, bottom: Math.max(insets.bottom, 16) + 16 }}
        onPress={() => console.log('save')}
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
  inputContainer: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  textInput: {
    fontSize: 17,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowContainer: {
    // borderRadius: 10, // TEST: Remove this too
    // overflow: 'hidden', // TEST: Remove this - causes Host layout bug
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  label: {
    fontSize: 17,
  },
});
