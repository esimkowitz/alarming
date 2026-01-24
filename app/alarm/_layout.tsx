import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { isIOS26OrLater } from '@/lib/ios';

const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

export default function AlarmLayout() {
  return (
    <Stack
      screenOptions={{
        headerTransparent: Platform.OS === 'ios',
        headerBlurEffect: isIOS26 ? undefined : 'regular',
      }}
    >
      <Stack.Screen name="new" options={{ title: 'New Alarm' }} />
      <Stack.Screen name="[id]" options={{ title: 'Edit Alarm' }} />
      <Stack.Screen name="sound" options={{ title: 'Alarm Sound' }} />
      <Stack.Screen name="select" options={{ title: 'Select' }} />
    </Stack>
  );
}
