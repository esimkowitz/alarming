import { Stack } from 'expo-router';

/**
 * Everything shown because of an alarm. Sharing one full-screen layer lets the
 * ringing, challenge and wake-up check screens replace each other without the (often white)
 * screen behind them flashing up at wake-up time.
 */
export default function SessionLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        animation: 'fade',
        contentStyle: { backgroundColor: '#000' },
      }}
    >
      <Stack.Screen name="ringing/[id]" />
      <Stack.Screen name="challenge" />
      <Stack.Screen name="awake" />
    </Stack>
  );
}
