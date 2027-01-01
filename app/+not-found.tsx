import { Stack, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { useColorScheme } from '@/components/useColorScheme';
import { useHeaderOptions } from '@/components/useHeaderOptions';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN } from '@/constants/Layout';

export default function NotFoundScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerOptions = useHeaderOptions();

  return (
    <>
      <Stack.Screen options={headerOptions} />
      <View
        style={[
          styles.screen,
          { backgroundColor: colors.background, paddingRight: insets.right + PAGE_MARGIN },
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[styles.headline, { color: colors.text }]}
          maxFontSizeMultiplier={1.4}
        >
          Nothing here
        </Text>
        <Text style={[styles.words, { color: colors.text }]}>There’s no such page.</Text>
        <BigButton title="Go to alarms" onPress={() => router.navigate('/alarms')} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: PAGE_MARGIN,
  },
  headline: {
    ...displayText(44),
  },
  words: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    marginTop: 12,
    marginBottom: 32,
  },
});
