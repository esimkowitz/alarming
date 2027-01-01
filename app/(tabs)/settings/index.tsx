import type { MotionStatus, ScreenAccess } from 'expo-alarm';
import type { PermissionStatus } from 'expo-camera';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AboutRows, LinkRow } from '@/components/AboutRows';
import { AlarmRows } from '@/components/AlarmRows';
import { CollapsingHeader, useCollapsingHeader } from '@/components/CollapsingHeader';
import { confirmDelete } from '@/components/confirmDelete';
import { DeleteRow } from '@/components/DeleteRow';
import { SettingRow } from '@/components/SettingRow';
import { useAlarmPermission, useScreenAccess } from '@/components/useAlarmPermission';
import { useCameraPermission } from '@/components/useCameraPermission';
import { useColorScheme } from '@/components/useColorScheme';
import { useMotionAccess } from '@/components/useMotionAccess';
import { useNfcStatus } from '@/components/useNfcStatus';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { Links } from '@/constants/Links';
import type { NfcState } from '@/lib/codes/nfcState';
import { useMorningsStore, useSettingsStore, useTargetsStore } from '@/lib/stores';
import { useLaunchStore } from '@/lib/stores/launch';
import { alarmDefaults, toSettings } from '@/lib/types';
import { deviceName } from '@/lib/utils/device';

/** Drawn once the app has launched, as this tab is out of sight until then */
export default function SettingsTab() {
  const launched = useLaunchStore((state) => state.launched);
  return launched ? <SettingsScreen /> : null;
}

function SettingsScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);
  const width = (window.width - insets.right) / (isWide ? 2 : 1);

  const { settings, updateSettings } = useSettingsStore();
  const defaults = alarmDefaults(settings);
  const codes = useTargetsStore((state) => state.targets.length);
  const hasHistory = useMorningsStore((state) => state.mornings.length > 0);
  const permission = useAlarmPermission();
  const screen = useScreenAccess();
  const camera = useCameraPermission();
  const nfc = useNfcStatus();
  const motion = useMotionAccess();
  const { header, scroll, space, endRoom } = useCollapsingHeader();

  const heading = (text: string) => (
    <Text accessibilityRole="header" style={[styles.section, { color: colors.text }]}>
      {text}
    </Text>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <CollapsingHeader {...header} title={['Settings']} accessory="hardHat" />
      <Animated.ScrollView
        {...scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 + endRoom }}
        contentInsetAdjustmentBehavior="never"
      >
        {space}
        <View style={[{ paddingRight: insets.right }, isWide && styles.wide]}>
          <View style={[styles.half, { width }]}>
            {heading('New alarms start with')}
            <AlarmRows
              values={defaults}
              onChange={(changes) => updateSettings(toSettings(changes))}
              onOpenSound={() => router.push('/settings/sound')}
              showsSilence
            />
          </View>
          <View style={[styles.half, { width }]}>
            {heading('Your alarms')}
            <SettingRow
              label="Codes and tags"
              value={codes === 0 ? 'None' : String(codes)}
              opens="screen"
              onPress={() => router.push('/settings/codes')}
            />
            <SettingRow
              label="Permission to ring"
              value={permission.status === 'authorized' ? 'Allowed' : 'Not allowed'}
              opens="screen"
              onPress={permission.change}
            />
            <SettingRow
              label={Platform.OS === 'ios' ? 'Notifications' : 'Show on the screen'}
              value={screenValue(screen.access)}
              opens="screen"
              onPress={screen.change}
            />
            <SettingRow
              label="Camera"
              value={cameraValue(camera.status)}
              opens="screen"
              onPress={camera.change}
            />
            <SettingRow
              label="NFC"
              value={nfcValue(nfc.state)}
              opens={nfc.fix && 'screen'}
              onPress={nfc.fix}
            />
            {heading('Your data')}
            <LinkRow label="Privacy" url={Links.privacy} />
            {/* Only iOS can read motion, so this row comes and goes, and stays last among the rows that do */}
            {Platform.OS === 'ios' && motion.status !== 'unavailable' && (
              <SettingRow
                label="Motion data"
                value={motionValue(motion.status)}
                opens="screen"
                onPress={motion.status === 'notDetermined' ? motion.ask : motion.openSettings}
              />
            )}
            {hasHistory && <DeleteRow title="Delete history" onPress={confirmDeleteHistory} />}
            {heading('About')}
            <AboutRows />
          </View>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

/** Blank until the first check, so that the row never says "Not allowed" for a moment too early */
function cameraValue(status: PermissionStatus | null): string {
  if (status === null) return '';
  if (status === 'granted') return 'Allowed';
  return status === 'undetermined' ? 'Not asked yet' : 'Not allowed';
}

/** Blank until the first check. Android may still ask after one no, so that is not told apart. */
function screenValue(access: ScreenAccess | null): string {
  if (access === null) return '';
  if (access === 'authorized') return 'Allowed';
  if (access === 'notDetermined' && Platform.OS === 'ios') return 'Not asked yet';
  return access === 'notificationOnly' ? 'Only when unlocked' : 'Not allowed';
}

/** Blank until the first check. Not asked yet means the mornings page has not asked either. */
function motionValue(status: MotionStatus | null): string {
  if (status === null) return '';
  if (status === 'authorized') return 'Allowed';
  return status === 'notDetermined' ? 'Not asked yet' : 'Not allowed';
}

/** Blank until the first check, as with the camera */
function nfcValue(state: NfcState | null): string {
  if (state === null) return '';
  if (state === 'missing') return `Not on this ${deviceName}`;
  return state === 'on' ? 'On' : 'Off';
}

const confirmDeleteHistory = () =>
  confirmDelete(
    'Delete your history?',
    () => void useMorningsStore.getState().deleteHistory().catch(console.error),
    'Your mornings and your longest run will be gone. Your alarms stay.'
  );

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
  },
  half: {
    paddingHorizontal: 24,
  },
  section: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
  },
});
