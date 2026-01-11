import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { isIOS26OrLater } from '@/lib/ios';

export default function AlarmLayout() {
  const ios26HeaderOptions = Platform.OS === 'ios' ? {
    headerTransparent: true,
    headerBlurEffect: isIOS26OrLater() ? undefined : 'regular' as const,
  } : {};

  return (
    <Stack>
      <Stack.Screen
        name="new"
        options={{
          title: 'New Alarm',
          presentation: 'card',
          ...ios26HeaderOptions,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Edit Alarm',
          presentation: 'card',
          ...ios26HeaderOptions,
        }}
      />
    </Stack>
  );
}
