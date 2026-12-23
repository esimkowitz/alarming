import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { ThemeWrapper } from '@/components/ThemeWrapper';
import { initializeDatabase } from '@/lib/db';
import { useAlarmsStore, useTargetsStore, useSettingsStore } from '@/lib/stores';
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
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  useEffect(() => {
    initializeDatabase()
      .then(() => {
        loadAlarms();
        loadTargets();
        loadSettings();
        setDbReady(true);
      })
      .catch(setDbError);
  }, [loadAlarms, loadTargets, loadSettings]);

  useAlarmRouting(dbReady);

  useEffect(() => {
    if (dbError) throw dbError;
  }, [dbError]);

  useEffect(() => {
    if (dbReady) SplashScreen.hide();
  }, [dbReady]);

  return dbReady ? <RootLayoutNav /> : null;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  const editorOptions = {
    headerShown: false,
    ...(Platform.OS === 'ios' && {
      presentation: 'fullScreenModal' as const,
      gestureDirection: 'vertical' as const,
    }),
  };

  return (
    <ThemeWrapper>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="alarm" options={editorOptions} />
        <Stack.Screen name="code" options={editorOptions} />
        <Stack.Screen
          name="(session)"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            gestureEnabled: false,
          }}
        />
      </Stack>
    </ThemeWrapper>
  );
}
