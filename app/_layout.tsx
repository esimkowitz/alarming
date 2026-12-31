import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
// Sets up its native module before the first screen is built, not during
import 'react-native-gesture-handler';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { useStatusBarStore } from '@/components/LightStatusBar';
import { ThemeWrapper } from '@/components/ThemeWrapper';
import { initializeDatabase } from '@/lib/db';
import { useAlarmsStore, useMorningsStore, useTargetsStore, useSettingsStore } from '@/lib/stores';
import { useWelcome } from '@/components/useWelcome';
import { useAlarmRouting } from '@/lib/scheduling/useAlarmRouting';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<Error | null>(null);

  const loadAlarms = useAlarmsStore((state) => state.loadAlarms);
  const loadTargets = useTargetsStore((state) => state.loadTargets);
  const loadMornings = useMorningsStore((state) => state.loadMornings);
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  useEffect(() => {
    initializeDatabase()
      .then(async () => {
        loadAlarms();
        loadTargets();
        loadMornings();
        loadSettings();
        // The first screen already shows what Control Center or Siri switched. If that fails, the
        // routing below tries again.
        await useAlarmsStore.getState().importOutside().catch(console.error);
        setDbReady(true);
      })
      .catch(setDbError);
  }, [loadAlarms, loadTargets, loadMornings, loadSettings]);

  useAlarmRouting(dbReady);

  useEffect(() => {
    if (dbError) throw dbError;
  }, [dbError]);

  return dbReady ? <RootLayoutNav /> : null;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const isLight = useStatusBarStore((state) => state.isLight);
  const isFirstTime = useWelcome();

  // Covers the whole screen, and keeps the page below attached. With `fullScreenModal` iOS takes that
  // page away, so it does not notice that an iPhone Duo is turned or folded: the safe area stays
  // wrong in both, and the buttons of the page below jump when it comes back.
  const overThePage =
    Platform.OS === 'ios' ? ('transparentModal' as const) : ('fullScreenModal' as const);

  const editorOptions = {
    headerShown: false,
    ...(Platform.OS === 'ios' && {
      presentation: overThePage,
      gestureDirection: 'vertical' as const,
    }),
  };

  return (
    <ThemeWrapper>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
            ...(Platform.OS === 'ios' && { statusBarStyle: isLight ? 'light' : 'auto' }),
          }}
        />
        <Stack.Screen
          name="welcome"
          options={{
            headerShown: false,
            presentation: overThePage,
            gestureEnabled: false,
            // Already there when the splash screen goes
            animation: isFirstTime ? 'none' : 'default',
          }}
        />
        <Stack.Screen name="alarm" options={editorOptions} />
        <Stack.Screen name="code" options={editorOptions} />
        <Stack.Screen
          name="(session)"
          options={{
            headerShown: false,
            presentation: overThePage,
            gestureEnabled: false,
          }}
        />
      </Stack>
    </ThemeWrapper>
  );
}
