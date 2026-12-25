import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { TagWaves } from '../TagWaves';
import { useColorScheme } from '../useColorScheme';

interface TagPageProps {
  /** Where the tag is */
  name: string;
  isFound: boolean;
  /** What to do there */
  advice?: string;
  /** The main button, if there is one */
  children?: ReactNode;
  onMissing: () => void;
}

/** What the tag challenge looks like, on both platforms. */
export function TagPage({ name, isFound, advice, children, onMissing }: TagPageProps) {
  const { wake } = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);

  const space = window.width - insets.right - 48;
  const width = isWide ? (space - 24) / 2 : space;
  const pictureWidth = Math.min(342, width, window.height * (isWide ? 0.8 : 0.4));

  const words = (
    <Text
      accessibilityRole="header"
      style={[styles.headline, { color: wake.text }]}
      maxFontSizeMultiplier={1.2}
    >
      {isFound ? 'Found it!' : 'Go and tap'}
      {'\n'}
      {name}
    </Text>
  );
  const picture = (
    <View style={styles.picture}>
      <TagWaves width={pictureWidth} />
    </View>
  );
  const hint = advice && (
    <Text
      style={[styles.advice, isWide && styles.adviceBeside, { color: wake.text }]}
      accessibilityLiveRegion="polite"
      maxFontSizeMultiplier={1.6}
    >
      {advice}
    </Text>
  );
  const actions = (
    <View>
      {children}
      <Pressable
        style={({ pressed }) => [styles.missing, pressed && styles.pressed]}
        onPress={onMissing}
        disabled={isFound}
        accessibilityRole="button"
      >
        <Text style={[styles.missingText, { color: wake.text }]} maxFontSizeMultiplier={1.6}>
          Tag missing?
        </Text>
      </Pressable>
    </View>
  );

  if (isWide) {
    return (
      <View style={styles.wide}>
        <View style={[styles.center, { width }]}>{picture}</View>
        <View style={{ width }}>
          <View style={[styles.fill, styles.center]}>
            {words}
            {hint}
          </View>
          {actions}
        </View>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.stacked} alwaysBounceVertical={false}>
      {words}
      {picture}
      {hint}
      <View style={styles.fill} />
      {actions}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
  },
  stacked: {
    flexGrow: 1,
  },
  wide: {
    flex: 1,
    flexDirection: 'row',
    gap: 24,
  },
  headline: {
    ...displayText(44),
    marginTop: 12,
    marginBottom: 20,
  },
  picture: {
    alignItems: 'center',
  },
  advice: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    // As high as two lines, so that nothing moves when it changes
    minHeight: 46,
    textAlign: 'center',
    marginVertical: 16,
    marginHorizontal: 12,
  },
  adviceBeside: {
    textAlign: 'left',
    marginVertical: 0,
    marginHorizontal: 0,
  },
  missing: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
