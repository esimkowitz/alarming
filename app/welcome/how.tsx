import { getAuthorizationStatus, getScreenAccess } from 'expo-alarm';
import { useRouter } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useColorScheme } from '@/components/useColorScheme';
import { pageAfter, useWelcomeSteps } from '@/components/useWelcomeSteps';
import { WelcomePage } from '@/components/WelcomePage';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN } from '@/constants/Layout';
import { deviceName } from '@/lib/utils/device';

const STEPS = [
  {
    title: 'I ring',
    text:
      Platform.OS === 'ios'
        ? `Also when your ${deviceName} is silent or in a Focus.`
        : 'Also when your phone is silent or on Do Not Disturb.',
    icon: 'M6 20c0-9 3-13 8-13s8 4 8 13zM14 7V4M11 23q3 3 6 0',
  },
  {
    title: 'You do your bit',
    text: 'A sum, a code in the kitchen: whatever you picked the night before.',
    icon: 'M4 8h8M8 4v8M16 17h8M5 16l6 6M11 16l-6 6M17 8h7',
  },
  {
    title: 'Then I’m quiet',
    text: 'Give up halfway, and I ring again.',
    icon: 'M22 14a8 8 0 1 1-3-6.2M20 3v5h-5',
  },
];

export default function HowScreen() {
  const router = useRouter();
  const { wake } = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const { close } = useWelcomeSteps();

  const goOn = async () => {
    router.navigate(pageAfter(await getAuthorizationStatus(), await getScreenAccess()));
  };

  return (
    <WelcomePage
      title="How I work"
      mood="startled"
      main={{ title: 'Continue', onPress: () => void goOn().catch(console.error) }}
      onClose={close}
    >
      {STEPS.map(({ title, text, icon }, index) => (
        <View
          key={title}
          accessible
          // It cools like the screen does while a challenge is solved
          style={[
            styles.step,
            { backgroundColor: wake.steps[index], paddingRight: insets.right + PAGE_MARGIN },
          ]}
        >
          <Svg width={42} height={42} viewBox="0 0 28 28">
            <Path
              d={icon}
              fill="none"
              stroke={wake.text}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <View style={styles.words}>
            <Text style={[styles.title, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
              {title}
            </Text>
            <Text style={[styles.text, { color: wake.text }]} maxFontSizeMultiplier={2}>
              {text}
            </Text>
          </View>
        </View>
      ))}
    </WelcomePage>
  );
}

const styles = StyleSheet.create({
  step: {
    minHeight: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingLeft: PAGE_MARGIN,
    paddingVertical: 12,
  },
  words: {
    flex: 1,
  },
  title: {
    ...displayText(25),
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 23,
  },
});
