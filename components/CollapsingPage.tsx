import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Colors from '@/constants/Colors';
import { isWideWindow } from '@/constants/Layout';
import type { Accessory } from './ClockGear';
import { CollapsingHeader, useCollapsingHeader } from './CollapsingHeader';
import { useColorScheme } from './useColorScheme';

interface CollapsingPageProps {
  /** A small line over the title */
  intro?: string;
  /** The title, in one part, or two that move onto one line as it collapses */
  title: string[];
  accessory: Accessory;
  /**
   * What is on the page, as one column, or two that are side by side when `isWide`. `width` is that
   * of a column, its padding included.
   */
  children: (width: number, isWide: boolean) => ReactNode;
}

/** A page that scrolls under a collapsing header */
export function CollapsingPage({ intro, title, accessory, children }: CollapsingPageProps) {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);
  const width = (window.width - insets.right) / (isWide ? 2 : 1);
  const { header, scroll, space, endRoom } = useCollapsingHeader({ hasIntro: intro !== undefined });

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <CollapsingHeader {...header} intro={intro} title={title} accessory={accessory} />
      <Animated.ScrollView
        {...scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 + endRoom }}
        contentInsetAdjustmentBehavior="never"
      >
        {space}
        <View style={[{ paddingRight: insets.right }, isWide && styles.wide]}>
          {children(width, isWide)}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
  },
});
