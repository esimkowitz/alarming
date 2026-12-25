import Constants from 'expo-constants';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';

import { useAlarmPermission } from '@/components/useAlarmPermission';
import { pageAfter, useWelcomeSteps } from '@/components/useWelcomeSteps';
import { WelcomePage } from '@/components/WelcomePage';

/** iOS asks only once, so after a no only its settings can help. Goes on by itself once they did. */
export default function DeniedScreen() {
  const router = useRouter();
  const { close, finish } = useWelcomeSteps();
  const { status } = useAlarmPermission();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (isFocused && status === 'authorized') router.replace(pageAfter(status, 'authorized'));
  }, [isFocused, status, router]);

  // iOS 27 often opens the first page of Settings instead of ours, so say the way
  const place =
    Platform.OS === 'ios'
      ? `Settings > Apps > ${Constants.expoConfig?.name ?? 'Alarming'}`
      : 'Settings';

  return (
    <WelcomePage
      title="I can’t ring yet"
      text={`Alarms are switched off for me. Turn them on in ${place}, or I’ll stay quiet in the morning.`}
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
