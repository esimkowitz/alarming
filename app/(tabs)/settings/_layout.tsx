import { Stack } from 'expo-router';

import { useHeaderOptions } from '@/components/useHeaderOptions';

export default function SettingsLayout() {
  return (
    <Stack screenOptions={useHeaderOptions()}>
      <Stack.Screen name="index" options={{ headerShown: false, title: 'Settings' }} />
    </Stack>
  );
}
