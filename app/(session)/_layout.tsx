import { Stack } from 'expo-router';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

/**
 * Everything shown because of an alarm. Sharing one full-screen layer lets the
 * ringing, challenge and wake-up check screens replace each other without the (often white)
 * screen behind them flashing up at wake-up time.
 */
export default function SessionLayout() {
  const { wake } = Colors[useColorScheme()];

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        animation: 'fade',
        contentStyle: { backgroundColor: wake.steps[0] },
      }}
    >
      <Stack.Screen name="ringing/[id]" />
      <Stack.Screen name="challenge" />
      <Stack.Screen name="awake" />
    </Stack>
  );
}
