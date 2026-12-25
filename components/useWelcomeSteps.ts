import type { AuthorizationStatus, ScreenAccess } from 'expo-alarm';
import { useRouter } from 'expo-router';

import { nextStep } from '@/lib/onboarding/next';
import { useSettingsStore } from '@/lib/stores';

const PAGES = {
  allow: '/welcome/allow',
  denied: '/welcome/denied',
  alarm: '/welcome/ready',
} as const;

export const pageAfter = (status: AuthorizationStatus, screen: ScreenAccess) =>
  PAGES[nextStep(status, screen)];

/** The ways out of the welcome. */
export function useWelcomeSteps() {
  const router = useRouter();
  const { settings, updateSettings } = useSettingsStore.getState();

  return {
    /** Undefined the first time, as it can't be closed then */
    close: settings.hasSeenWelcome ? () => router.dismissTo('/settings') : undefined,
    finish: () => {
      updateSettings({ hasSeenWelcome: true });
      router.dismissTo('/alarms');
    },
  };
}
