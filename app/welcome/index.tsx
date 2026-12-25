import { useRouter } from 'expo-router';
import { BackHandler } from 'react-native';

import { useAndroidBack } from '@/components/useAndroidBack';
import { useWelcomeSteps } from '@/components/useWelcomeSteps';
import { WelcomePage } from '@/components/WelcomePage';

export default function HelloScreen() {
  const router = useRouter();
  const { close } = useWelcomeSteps();
  // The first time, it leaves the app rather than the welcome
  useAndroidBack(close ?? BackHandler.exitApp);

  return (
    <WelcomePage
      title="I’m the alarm that makes you get up"
      text="To stop me, you have to do something first. Solve a sum, or go and scan the kettle."
      mood="awake"
      main={{ title: 'Let’s set me up', onPress: () => router.navigate('/welcome/how') }}
      onClose={close}
    />
  );
}
