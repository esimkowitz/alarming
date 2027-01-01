import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PAGE_MARGIN, belowAlarmBanner, isWideWindow } from '@/constants/Layout';
import type { Mood } from '@/lib/clock/faces';
import { ClockFace } from './ClockFace';
import { useNow } from './useNow';

interface WakeLayoutProps {
  background: string;
  mood: Mood;
  /** The size of the clock when stacked, as a share of the space. The smaller result wins. */
  clock: { ofWidth: number; ofHeight: number };
  /** Gets the width it has to fit in */
  text: (width: number) => ReactNode;
  actions: ReactNode;
}

/**
 * Text, the clock and the buttons of a screen that wakes someone up: stacked, or side by side where
 * there is room for it, like on an open iPhone Duo.
 */
export function WakeLayout({ background, mood, clock, text, actions }: WakeLayoutProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const now = useNow();

  const width = window.width - insets.right;
  const paddingTop = belowAlarmBanner(insets.top);
  const paddingBottom = insets.bottom + 8;

  const isWide = isWideWindow(window);
  const clockSize = isWide
    ? Math.min(width * 0.6, window.height)
    : Math.min(width * clock.ofWidth, window.height * clock.ofHeight);
  const face = (
    <ClockFace mood={mood} hour={now.getHours()} minute={now.getMinutes()} size={clockSize} />
  );

  if (isWide) {
    return (
      <View style={[styles.wide, { backgroundColor: background, paddingRight: insets.right }]}>
        <View style={styles.wideClock}>{face}</View>
        <View style={[styles.wideDetails, { paddingTop, paddingBottom }]}>
          <View style={styles.wideText}>{text(width / 2)}</View>
          {actions}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.stacked, { backgroundColor: background, paddingRight: insets.right }]}>
      {/* A time as wide as an unfolded phone would push the clock behind the buttons */}
      <View style={{ paddingTop }}>{text(Math.min(width, window.height * 0.55))}</View>
      <View style={[styles.clock, { marginHorizontal: (width - clockSize) / 2 }]}>{face}</View>
      <View
        style={[
          styles.actions,
          { backgroundColor: background, right: insets.right, paddingBottom },
        ]}
      >
        {actions}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stacked: {
    flex: 1,
    overflow: 'hidden',
  },
  clock: {
    marginTop: 16,
  },
  actions: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    paddingHorizontal: PAGE_MARGIN,
  },
  wide: {
    flex: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  wideClock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wideDetails: {
    flex: 1,
    paddingRight: PAGE_MARGIN,
  },
  wideText: {
    flex: 1,
    justifyContent: 'center',
  },
});
