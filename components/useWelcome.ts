import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { isNewHere } from '@/lib/onboarding/next';
import { useAlarmsStore, useSettingsStore } from '@/lib/stores';
import { useLaunchStore } from '@/lib/stores/launch';

/**
 * Opens the welcome over the tabs for someone who is new, and only then hides the splash screen.
 * Call once, below the root layout, when everything is loaded.
 *
 * @returns Whether it is still the first time.
 */
export function useWelcome(): boolean {
  const router = useRouter();
  const hasSeenWelcome = useSettingsStore((state) => state.settings.hasSeenWelcome);
  const [isNew] = useState(() =>
    isNewHere(useSettingsStore.getState().settings, useAlarmsStore.getState().alarms)
  );

  useEffect(() => {
    if (isNew) {
      router.push('/welcome');
    } else if (!useSettingsStore.getState().settings.hasSeenWelcome) {
      // Or someone who has used the app would be greeted after deleting the last alarm
      useSettingsStore.getState().updateSettings({ hasSeenWelcome: true, hasSeenTips: true });
    }
    // The welcome is drawn in the next frame
    requestAnimationFrame(() => {
      SplashScreen.hide();
      useLaunchStore.setState({ launched: true });
    });
  }, [isNew, router]);

  return isNew && !hasSeenWelcome;
}
