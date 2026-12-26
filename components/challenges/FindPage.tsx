import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { displayText, Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';

interface FindPageProps {
  /** What to do, before the name: "Go and tap" */
  task: string;
  /** Where to go */
  name: string;
  isFound: boolean;
  color: string;
  nameColor?: string;
  picture: (width: number) => ReactNode;
  /** The most of the window's height that is as wide as the picture */
  pictureShare: { wide: number; narrow: number };
  /** What to do there */
  advice?: string;
  /** VoiceOver and TalkBack read the advice when it changes */
  isLive?: boolean;
  /** The buttons */
  children: ReactNode;
}

/** The page of a challenge that sends someone to a thing in the house. */
export function FindPage({
  task,
  name,
  isFound,
  color,
  nameColor = color,
  picture,
  pictureShare,
  advice,
  isLive = false,
  children,
}: FindPageProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);

  const space = window.width - insets.right - 48;
  const width = isWide ? (space - 24) / 2 : space;
  const share = isWide ? pictureShare.wide : pictureShare.narrow;
  const shown = (
    <View style={styles.picture}>{picture(Math.min(342, width, window.height * share))}</View>
  );

  const words = (
    <Text
      accessibilityRole="header"
      style={[styles.headline, { color }]}
      maxFontSizeMultiplier={1.2}
    >
      {isFound ? 'Found it!' : task}
      {'\n'}
      <Text style={{ color: nameColor }}>{name}</Text>
    </Text>
  );
  const hint = advice && (
    <Text
      style={[styles.advice, isWide && styles.adviceBeside, { color }]}
      accessibilityLiveRegion={isLive ? 'polite' : 'none'}
      maxFontSizeMultiplier={1.6}
    >
      {advice}
    </Text>
  );

  if (isWide) {
    return (
      <View style={styles.wide}>
        <View style={[styles.center, { width }]}>{shown}</View>
        <View style={{ width }}>
          <View style={[styles.fill, styles.center]}>
            {words}
            {hint}
          </View>
          {children}
        </View>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.stacked} alwaysBounceVertical={false}>
      {words}
      {shown}
      {hint}
      <View style={styles.fill} />
      {children}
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
});
