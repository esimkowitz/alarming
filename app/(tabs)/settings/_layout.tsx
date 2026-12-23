import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';

const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

export default function SettingsLayout() {
  const colors = Colors[useColorScheme()];

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Settings',
          headerLargeTitle: true,
          headerTransparent: Platform.OS === 'ios',
          headerBlurEffect: isIOS26 ? undefined : 'regular',
          headerLargeTitleShadowVisible: false,
          headerTintColor: colors.text,
          ...(Platform.OS === 'android' && {
            headerStyle: { backgroundColor: colors.background },
            headerShadowVisible: false,
          }),
        }}
      />
    </Stack>
  );
}
