import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { TagWaves } from '../TagWaves';
import { useColorScheme } from '../useColorScheme';
import { FindPage } from './FindPage';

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
export function TagPage({ children, onMissing, ...page }: TagPageProps) {
  const { wake } = Colors[useColorScheme()];

  return (
    <FindPage
      {...page}
      task="Go and tap"
      color={wake.text}
      picture={(width) => <TagWaves width={width} />}
      pictureShare={{ wide: 0.8, narrow: 0.4 }}
      isLive
    >
      {children}
      <Pressable
        style={({ pressed }) => [styles.missing, pressed && styles.pressed]}
        onPress={onMissing}
        disabled={page.isFound}
        accessibilityRole="button"
      >
        <Text style={[styles.missingText, { color: wake.text }]} maxFontSizeMultiplier={1.6}>
          Tag missing?
        </Text>
      </Pressable>
    </FindPage>
  );
}

const styles = StyleSheet.create({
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
