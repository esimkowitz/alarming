import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { NativeTabs, Icon, Label, VectorIcon } from 'expo-router/unstable-native-tabs';
import { DynamicColorIOS, Platform } from 'react-native';

export default function TabLayout() {
  // Define colors for iOS using DynamicColorIOS, fallback to strings for other platforms
  const defaultLabelColor = Platform.OS === 'ios'
    ? DynamicColorIOS({ light: '#8e8e93', dark: '#8e8e93' })
    : '#8e8e93';

  const selectedLabelColor = Platform.OS === 'ios'
    ? DynamicColorIOS({ light: '#2f95dc', dark: '#fff' })
    : '#2f95dc';

  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      labelStyle={{
        default: {
          color: defaultLabelColor,
        },
        selected: {
          color: selectedLabelColor,
        },
      }}
    >
      <NativeTabs.Trigger name="alarms">
        <Icon
          sf={{ default: 'bell', selected: 'bell.fill' }}
          androidSrc={<VectorIcon family={MaterialIcons} name="alarm" />}
        />
        <Label>Alarms</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="targets">
        <Icon
          sf={{ default: 'qrcode', selected: 'qrcode' }}
          androidSrc={<VectorIcon family={MaterialIcons} name="qr-code" />}
        />
        <Label>Targets</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <Icon
          sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          androidSrc={<VectorIcon family={MaterialIcons} name="settings" />}
        />
        <Label>Settings</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
