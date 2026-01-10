import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { isIOS26OrLater } from '@/lib/ios';

export default function AlarmsLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Alarms',
          headerLargeTitle: true,
          headerTransparent: Platform.OS === 'ios',
          headerBlurEffect: isIOS26OrLater() ? undefined : 'regular',
          headerLargeTitleShadowVisible: false,
        }}
      />
    </Stack>
  );
}
