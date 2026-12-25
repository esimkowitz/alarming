import { Stack } from 'expo-router';

import { PageLayer } from '@/components/PageLayer';
import { useColorScheme } from '@/components/useColorScheme';
import { useHeaderOptions } from '@/components/useHeaderOptions';
import Colors from '@/constants/Colors';
import { useSettingsStore } from '@/lib/stores';

/** What a new user sees first, and anyone can open again from Settings. */
export default function WelcomeLayout() {
  const colors = Colors[useColorScheme()];
  // The first time there is nothing to go back to, so no X and no header for it
  const hasSeenWelcome = useSettingsStore((state) => state.settings.hasSeenWelcome);

  return (
    <PageLayer name="welcome">
      <Stack
        screenOptions={{
          ...useHeaderOptions(),
          headerShown: hasSeenWelcome,
          headerBackVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="how" />
        <Stack.Screen name="allow" />
        <Stack.Screen name="denied" />
        <Stack.Screen
          name="ready"
          options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
        />
      </Stack>
    </PageLayer>
  );
}
