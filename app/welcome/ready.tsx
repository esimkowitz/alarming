import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { useAndroidBack } from '@/components/useAndroidBack';
import { useWelcomeSteps } from '@/components/useWelcomeSteps';
import { WelcomePage } from '@/components/WelcomePage';
import { Links } from '@/constants/Links';
import { useAlarmsStore, useSettingsStore } from '@/lib/stores';
import { describeDay, nextRing } from '@/lib/utils/nextAlarm';
import { formatTime } from '@/lib/utils/time';

const SECOND_ALARM = 'For anything you really can’t miss, set a second alarm on another device.';

/**
 * The last page. It first opens the editor over itself, and stays empty until that closes: with
 * "Save" there is an alarm, and with "Cancel" there is none.
 */
export default function ReadyScreen() {
  const router = useRouter();
  const { finish } = useWelcomeSteps();
  const alarms = useAlarmsStore((state) => state.alarms);
  const [before] = useState(() => new Set(alarms.map(({ id }) => id)));

  const hasOpenedEditor = useRef(false);
  const [isBack, setIsBack] = useState(false);
  useFocusEffect(
    useCallback(() => {
      if (hasOpenedEditor.current) {
        setIsBack(true);
        // From here on, quitting the app skips nothing
        useSettingsStore.getState().updateSettings({ hasSeenWelcome: true });
      } else {
        hasOpenedEditor.current = true;
        // Someone who starts the welcome again wants to see them again
        useSettingsStore.getState().updateSettings({ hasSeenTips: false });
        router.push('/alarm/new');
      }
    }, [router])
  );

  // There is nothing left to go back to
  useAndroidBack(finish);

  if (!isBack) return null;

  // Not one that could not be set, which is switched off again
  const made = alarms.find(({ id, enabled }) => enabled && !before.has(id));
  const page = made ? goodbye(made) : without(alarms.length > 0);

  return (
    <WelcomePage
      {...page}
      main={{ title: 'Done', onPress: finish }}
      second={{
        title: 'Terms',
        opens: 'website',
        onPress: () => void Linking.openURL(Links.terms).catch(console.error),
      }}
    />
  );
}

function goodbye(alarm: Parameters<typeof nextRing>[0]) {
  const now = new Date();
  const day = describeDay(nextRing(alarm, now), now);
  return {
    // The time stays together on one line
    title: `See you ${day} at\u00a0${formatTime(alarm.hour, alarm.minute).replace(/\s/g, '\u00a0')}`,
    text: SECOND_ALARM,
    mood: 'asleep' as const,
  };
}

function without(hasOthers: boolean) {
  const start = hasOthers
    ? 'Your alarms are just as you left them.'
    : 'Press the plus to set your first alarm.';
  return {
    title: 'Ready when you are',
    text: `${start} ${SECOND_ALARM}`,
    mood: 'awake' as const,
  };
}
