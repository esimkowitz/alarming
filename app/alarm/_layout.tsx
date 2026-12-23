import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function AlarmLayout() {
  const colors = Colors[useColorScheme()];

  return (
    <Stack
      screenOptions={{
        // The screens show their own headlines
        headerTitle: '',
        headerBackButtonDisplayMode: 'minimal',
        headerTintColor: colors.text,
        headerShadowVisible: false,
        ...(Platform.OS === 'ios'
          ? { headerTransparent: true }
          : { headerStyle: { backgroundColor: colors.background } }),
      }}
    />
  );
}
