import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from 'expo-font';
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
import { isIOS26OrLater } from '@/lib/ios';
import { useAlarmRouting } from '@/lib/scheduling/useAlarmRouting';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<Error | null>(null);
  const [loaded, error] = useFonts({
    ...FontAwesome.font,
  });

  const loadAlarms = useAlarmsStore((state) => state.loadAlarms);
  const loadTargets = useTargetsStore((state) => state.loadTargets);
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  // Initialize database and load data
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
    if (error) throw error;
    if (dbError) throw dbError;
  }, [error, dbError]);

  useEffect(() => {
    if (loaded && dbReady) {
      SplashScreen.hideAsync();
    }
  }, [loaded, dbReady]);

  if (!loaded || !dbReady) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

  // iOS 26+: Use fullScreenModal so ActionSheetIOS dimming works properly
  // (pageSheet modals clip the action sheet's dimming overlay)
  const editorOptions = isIOS26
    ? {
        headerShown: false,
        presentation: 'fullScreenModal' as const,
        gestureDirection: 'vertical' as const,
      }
    : {
        headerShown: false,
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
