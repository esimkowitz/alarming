import { requestAuthorization } from 'expo-alarm';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { Platform } from 'react-native';

import { pageAfter, useWelcomeSteps } from '@/components/useWelcomeSteps';
import { WelcomePage } from '@/components/WelcomePage';
import { askForScreen } from '@/lib/scheduling';
import { deviceName } from '@/lib/utils/device';

/**
 * Says why, before the system asks. The button is only "Continue": the choice is the system's to
 * offer, and Apple may reject an app that offers its own.
 */
export default function AllowScreen() {
  const router = useRouter();
  const { close } = useWelcomeSteps();

  const isAsking = useRef(false);
  const ask = async () => {
    if (isAsking.current) return;
    isAsking.current = true;
    try {
      const status = await requestAuthorization();
      if (status === 'authorized') await askForScreen();
      // Whatever they said about the screen, the alarm rings
      router.replace(pageAfter(status, 'authorized'));
    } finally {
      isAsking.current = false;
    }
  };

  return (
    <WelcomePage
      title="Can I wake you?"
      text={
        Platform.OS === 'ios'
          ? `Your ${deviceName} will ask if I can set alarms, so that I ring when it’s silent or in a Focus. Then it asks about notifications, my backup while you’re using it.`
          : 'Your phone will ask if I can send notifications. That’s how I show up on your screen when I ring.'
      }
      mood="asleep"
      main={{ title: 'Continue', onPress: () => void ask().catch(console.error) }}
      onClose={close}
    />
  );
}
