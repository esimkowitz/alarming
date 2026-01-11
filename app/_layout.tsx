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

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const [loaded, error] = useFonts({
    ...FontAwesome.font,
  });

  const loadAlarms = useAlarmsStore((state) => state.loadAlarms);
  const loadTargets = useTargetsStore((state) => state.loadTargets);
  const loadSettings = useSettingsStore((state) => state.loadSettings);

  // Initialize database and load data
  useEffect(() => {
    initializeDatabase();
    loadAlarms();
    loadTargets();
    loadSettings();
    setDbReady(true);
  }, []);

  useEffect(() => {
    if (error) throw error;
  }, [error]);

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

  // iOS 26+ uses modal (pageSheet) presentation - full-screen sheet sliding up from bottom
  const alarmPresentationOptions = isIOS26 ? {
    headerShown: false,
    presentation: 'modal' as const,
    gestureDirection: 'vertical' as const,
    contentStyle: { backgroundColor: 'transparent' },
  } : {
    headerShown: false,
  };

  return (
    <ThemeWrapper>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="alarm" options={alarmPresentationOptions} />
        <Stack.Screen
          name="ringing/[id]"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/qr"
          options={{
            title: 'Scan QR Code',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/nfc"
          options={{
            title: 'Scan NFC Tag',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/math"
          options={{
            title: 'Math Challenge',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="challenge/memory"
          options={{
            title: 'Memory Game',
            headerShown: false,
            gestureEnabled: false,
          }}
        />
      </Stack>
    </ThemeWrapper>
  );
}
