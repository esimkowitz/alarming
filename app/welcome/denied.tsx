import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Linking } from 'react-native';

import { useAlarmPermission } from '@/components/useAlarmPermission';
import { pageAfter, useWelcomeSteps } from '@/components/useWelcomeSteps';
import { WelcomePage } from '@/components/WelcomePage';
import { settingsPlace } from '@/lib/utils/device';

/** iOS asks only once, so after a no only its settings can help. Goes on by itself once they did. */
export default function DeniedScreen() {
  const router = useRouter();
  const { close, finish } = useWelcomeSteps();
  const { status } = useAlarmPermission();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused && status === 'authorized') router.replace(pageAfter(status, 'authorized'));
  }, [isFocused, status, router]);

  return (
    <WelcomePage
      title="I can’t ring yet"
      text={`Alarms are switched off for me. Turn them on in ${settingsPlace}, or I’ll stay quiet in the morning.`}
      mood="startled"
      isAlarmed
      main={{
        title: 'Open Settings',
        onPress: () => void Linking.openSettings().catch(console.error),
      }}
      second={{ title: 'Not now', onPress: finish }}
      onClose={close}
    />
  );
}
