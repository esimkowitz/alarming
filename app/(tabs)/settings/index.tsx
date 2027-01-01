import type { ScreenAccess } from 'expo-alarm';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { AboutRows, LinkRow } from '@/components/AboutRows';
import { AlarmRows } from '@/components/AlarmRows';
import { CollapsingPage } from '@/components/CollapsingPage';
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
import { PAGE_MARGIN } from '@/constants/Layout';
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

  const { settings, updateSettings } = useSettingsStore();
  const defaults = alarmDefaults(settings);
  const codes = useTargetsStore((state) => state.targets.length);
  const hasHistory = useMorningsStore((state) => state.mornings.length > 0);
  const permission = useAlarmPermission();
  const screen = useScreenAccess();
  const camera = useCameraPermission();
  const nfc = useNfcStatus();
  const motion = useMotionAccess();

  const heading = (text: string) => (
    <Text accessibilityRole="header" style={[styles.section, { color: colors.text }]}>
      {text}
    </Text>
  );

  return (
    <CollapsingPage title={['Settings']} accessory="hardHat">
      {(width) => (
        <>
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
              value={accessValue(camera.status, 'granted', 'undetermined')}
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
                value={accessValue(motion.status, 'authorized', 'notDetermined')}
                opens="screen"
                onPress={motion.status === 'notDetermined' ? motion.ask : motion.openSettings}
              />
            )}
            {hasHistory && <DeleteRow title="Delete history" onPress={confirmDeleteHistory} />}
            {heading('About')}
            <AboutRows />
          </View>
        </>
      )}
    </CollapsingPage>
  );
}

/**
 * Blank until the first check, so that the row never says "Not allowed" for a moment too early.
 * `notAsked` is the status that the row can still ask from, if it tells that apart.
 */
function accessValue<Status extends string>(
  status: Status | null,
  // As plain words, which also go with the camera's status, an enum
  allowed: `${NoInfer<Status>}`,
  notAsked?: `${NoInfer<Status>}`
): string {
  if (status === null) return '';
  if (status === allowed) return 'Allowed';
  return status === notAsked ? 'Not asked yet' : 'Not allowed';
}

/** Android may still ask after one no, so that is not told apart */
function screenValue(access: ScreenAccess | null): string {
  if (access === 'notificationOnly') return 'Only when unlocked';
  return accessValue(access, 'authorized', Platform.OS === 'ios' ? 'notDetermined' : undefined);
}

/** Blank until the first check, as with the permissions */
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
  half: {
    paddingHorizontal: PAGE_MARGIN,
  },
  section: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
  },
});
