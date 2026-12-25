import type { ScreenAccess } from 'expo-alarm';
import type { PermissionStatus } from 'expo-camera';
import { useRouter } from 'expo-router';
import { Alert, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AboutRows, LinkRow } from '@/components/AboutRows';
import { AlarmRows } from '@/components/AlarmRows';
import {
  CollapsingHeader,
  HeaderSpace,
  useHeaderScroll,
  useHeaderSizes,
} from '@/components/CollapsingHeader';
import { DeleteRow } from '@/components/DeleteRow';
import { SettingRow } from '@/components/SettingRow';
import { useAlarmPermission, useScreenAccess } from '@/components/useAlarmPermission';
import { useCameraPermission } from '@/components/useCameraPermission';
import { useClockAntics } from '@/components/useClockAntics';
import { useColorScheme } from '@/components/useColorScheme';
import { type NfcState, useNfcStatus } from '@/components/useNfcStatus';
import { useNow } from '@/components/useNow';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { Links } from '@/constants/Links';
import { useMorningsStore, useSettingsStore, useTargetsStore } from '@/lib/stores';
import { alarmDefaults, toSettings } from '@/lib/types';

export default function SettingsScreen() {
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
  const now = useNow();
  const sizes = useHeaderSizes({});
  const { scrollY, onScroll } = useHeaderScroll();
  const antics = useClockAntics(true);

  const heading = (text: string) => (
    <Text accessibilityRole="header" style={[styles.section, { color: colors.text }]}>
      {text}
    </Text>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <CollapsingHeader
        sizes={sizes}
        scrollY={scrollY}
        antics={antics}
        title={['Settings']}
        accessory="hardHat"
        hour={now.getHours()}
        minute={now.getMinutes()}
      />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToOffsets={[0, sizes.distance]}
        snapToEnd={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        contentInsetAdjustmentBehavior="never"
      >
        <HeaderSpace sizes={sizes} onPoke={antics.poke} />
        <View style={[{ paddingRight: insets.right }, isWide && styles.wide]}>
          <View style={[styles.half, { width }]}>
            {heading('New alarms start with')}
            <AlarmRows
              values={defaults}
              onChange={(changes) => updateSettings(toSettings(changes))}
              onOpenSound={() => router.push('/settings/sound')}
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
            {Platform.OS === 'android' && (
              <SettingRow
                label="Show on the screen"
                value={screenValue(screen.access)}
                opens="screen"
                onPress={screen.change}
              />
            )}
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
  return access === 'notificationOnly' ? 'Only when unlocked' : 'Not allowed';
}

/** Blank until the first check, as with the camera */
function nfcValue(state: NfcState | null): string {
  if (state === null) return '';
  if (state === 'missing') return 'Not on this phone';
  return state === 'on' ? 'On' : 'Off';
}

function confirmDeleteHistory(): void {
  Alert.alert(
    'Delete your history?',
    'Your mornings and your longest run will be gone. Your alarms stay.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void useMorningsStore.getState().deleteHistory().catch(console.error),
      },
    ]
  );
}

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
