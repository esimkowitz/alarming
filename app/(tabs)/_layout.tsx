import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { NativeTabs, Icon, Label, VectorIcon } from 'expo-router/unstable-native-tabs';
import { useSyncExternalStore } from 'react';
import { ImageSourcePropType, PixelRatio, Platform } from 'react-native';

// TODO: Re-enable labels on Android when expo-router native tabs stabilizes
// Labels are hidden due to flicker issue: https://github.com/expo/expo/issues/35116

// Preload high-res icons at module level for Android
const iconSize = Platform.OS === 'android' ? Math.round(24 * PixelRatio.get()) : 24;
const isAndroid = Platform.OS === 'android';

let iconsLoaded = false;
let iconSources: Record<string, ImageSourcePropType | undefined> = {};
const listeners = new Set<() => void>();

if (isAndroid) {
  Promise.all([
    MaterialIcons.getImageSource('alarm', iconSize, '#999'),
    MaterialIcons.getImageSource('qr-code', iconSize, '#999'),
    MaterialIcons.getImageSource('settings', iconSize, '#999'),
  ]).then(([alarm, qrCode, settings]) => {
    iconSources = {
      alarm: alarm ?? undefined,
      'qr-code': qrCode ?? undefined,
      settings: settings ?? undefined,
    };
    iconsLoaded = true;
    listeners.forEach(l => l());
  });
}

function useIconsReady() {
  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    () => iconsLoaded || !isAndroid,
    () => true
  );
}

export default function TabLayout() {
  const ready = useIconsReady();

  // Render with VectorIcon fallback until high-res icons are ready
  const alarmIcon = ready ? iconSources.alarm : undefined;
  const qrCodeIcon = ready ? iconSources['qr-code'] : undefined;
  const settingsIcon = ready ? iconSources.settings : undefined;

  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      tintColor="#2f95dc"
    >
      <NativeTabs.Trigger name="alarms">
        <Icon
          sf={{ default: 'bell', selected: 'bell.fill' }}
          androidSrc={alarmIcon ?? <VectorIcon family={MaterialIcons} name="alarm" />}
        />
        <Label hidden={isAndroid}>Alarms</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="targets">
        <Icon
          sf={{ default: 'qrcode', selected: 'qrcode' }}
          androidSrc={qrCodeIcon ?? <VectorIcon family={MaterialIcons} name="qr-code" />}
        />
        <Label hidden={isAndroid}>Targets</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <Icon
          sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          androidSrc={settingsIcon ?? <VectorIcon family={MaterialIcons} name="settings" />}
        />
        <Label hidden={isAndroid}>Settings</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
