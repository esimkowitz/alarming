import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { CLOCK_EMPTY, ClockFace } from '@/components/ClockFace';
import type { ClockAntics } from '@/components/useClockAntics';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { useSnoozesStore } from '@/lib/stores/snoozes';
import type { Alarm } from '@/lib/types';
import { describeWait, nextAlarm } from '@/lib/utils/nextAlarm';

const PAGE_MARGIN = 24;
const HEADER_HEIGHT = 252;
const PADDING_BOTTOM = 20;
/** Of the width between the margins */
const TEXT_SHARE = 0.56;
const INTRO_LINE_HEIGHT = 22;
const HEADLINE = displayText(44);
/** How far each follows the text size set on the phone */
const INTRO_MAX_SCALE = 1.6;
const HEADLINE_MAX_SCALE = 1.2;

const SMALL_INTRO = 14 / 17;
const SMALL_HEADLINE = 28 / 44;
/** Between the two parts of the headline once they share a line, at full size */
const WORD_SPACE = 10;
const COMPACT_PADDING_BOTTOM = 8;

/** Once the header is small, the clock sinks behind the alarms */
const SMALL_CLOCK = 140;
/** Of that clock, how much stays above them: its bells and eyes */
const PEEK_SHARE = 0.57;

/** Never "4 hours 7" on one line and "min" on the next */
const keepTogether = (text: string) => text.replace(/(\d) /g, '$1\u00a0');

const isNight = (now: Date) => now.getHours() >= 21 || now.getHours() < 6;

/** Awake while an alarm is coming, except at night */
export const isClockAwake = (
  alarms: Alarm[],
  now: Date,
  snoozes: { alarmId: string; until: number }[]
) => nextAlarm(alarms, now, snoozes) !== null && !isNight(now);

/** The lines of the large headline, which move onto one as it collapses */
function headlineParts(wait: string | null): string[] {
  if (wait === null) return ['Sleep in'];
  if (wait === 'less than a minute') return ['less than', 'a minute'];
  return keepTogether(wait).split(' ');
}

const mix = (from: number, to: number, share: number) => {
  'worklet';
  return from + (to - from) * share;
};

/** How far along the way from one point to another, from 0 to 1, starting and ending gently */
const ease = (value: number, start: number, end: number) => {
  'worklet';
  const share = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return share * share * (3 - 2 * share);
};

/** The sizes of the header, which the list needs too */
export function useNextAlarmHeader() {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const { fontScale } = window;
  const introScale = Math.min(fontScale, INTRO_MAX_SCALE);
  const headlineScale = Math.min(fontScale, HEADLINE_MAX_SCALE);
  const paddingTop = belowTopEdge(insets.top);

  // Room for one line of intro and two of headline, however many there are now
  const textHeight = INTRO_LINE_HEIGHT * introScale + 2 + 2 * HEADLINE.lineHeight * headlineScale;
  const full = Math.max(HEADER_HEIGHT, paddingTop + textHeight + PADDING_BOTTOM);
  const compact =
    paddingTop +
    INTRO_LINE_HEIGHT * SMALL_INTRO * introScale +
    HEADLINE.lineHeight * SMALL_HEADLINE * headlineScale +
    COMPACT_PADDING_BOTTOM;

  // It leans out of the corner of the screen, except where all of it fits next to the text: on an
  // iPhone Duo, which has its status icons in that corner, and on unfolded phones and tablets.
  const width = window.width - insets.right;
  const hasSideColumn = insets.right > 0;
  const isWhole = hasSideColumn || width >= 600;

  // On an iPhone Duo the status icons are beside it, and elsewhere above it
  const top = hasSideColumn ? 0 : insets.top;
  const edge = hasSideColumn ? 8 : PAGE_MARGIN;
  const besideText = width - PAGE_MARGIN - TEXT_SHARE * (width - 2 * PAGE_MARGIN) - edge;
  const clockSize = isWhole
    ? Math.min(268, HEADER_HEIGHT + 16 - top, besideText / (1 - 2 * CLOCK_EMPTY.side))
    : 268;
  const clockTop = isWhole ? (top + HEADER_HEIGHT - clockSize) / 2 : insets.top - 28;
  const clockRight = isWhole ? insets.right + edge - clockSize * CLOCK_EMPTY.side : -74;

  const smallTop = compact - PEEK_SHARE * SMALL_CLOCK;
  const smallRight = insets.right + 16 - SMALL_CLOCK * CLOCK_EMPTY.side;

  const clock = {
    size: clockSize,
    top: clockTop,
    right: clockRight,
    smallSize: SMALL_CLOCK,
    smallTop,
    smallRight,
  };
  return {
    full,
    compact,
    distance: full - compact,
    paddingTop,
    introScale,
    headlineScale,
    clock,
  };
}

/** A tap on the part of the square that the clock fills */
function ClockTarget({
  size,
  top,
  right,
  onPress,
}: {
  size: number;
  top: number;
  right: number;
  onPress: () => void;
}) {
  const inset = size * CLOCK_EMPTY.side;
  return (
    <Pressable
      // Decoration only, so VoiceOver passes it by
      accessible={false}
      onPress={onPress}
      style={[
        styles.clock,
        {
          top: top + inset,
          right: right + inset,
          width: size - 2 * inset,
          height: size - 2 * inset,
        },
      ]}
    />
  );
}

/** The room the header takes at the top of the list */
export function NextAlarmSpace({ onPoke }: { onPoke: () => void }) {
  const { full, clock } = useNextAlarmHeader();
  return (
    <View style={{ height: full }}>
      <ClockTarget size={clock.size} top={clock.top} right={clock.right} onPress={onPoke} />
    </View>
  );
}

interface NextAlarmHeaderProps {
  antics: ClockAntics;
  alarms: Alarm[];
  now: Date;
  scrollY: SharedValue<number>;
}

/** Stays at the top of the alarms, and gets smaller as they are scrolled */
export function NextAlarmHeader({ alarms, now, scrollY, antics }: NextAlarmHeaderProps) {
  const colors = Colors[useColorScheme()];
  const snoozes = useSnoozesStore((state) => state.snoozes);
  const next = nextAlarm(alarms, now, snoozes);
  const {
    full,
    compact,
    distance,
    paddingTop,
    introScale,
    headlineScale,
    clock: place,
  } = useNextAlarmHeader();
  const { size: clockSize, top: clockTop, right: clockRight } = place;
  const { smallSize, smallTop, smallRight } = place;
  const [isCollapsed, setCollapsed] = useState(false);
  useAnimatedReaction(
    () => scrollY.get() >= distance - 1,
    (now, before) => {
      if (now !== before) scheduleOnRN(setCollapsed, now);
    }
  );

  const frame = useAnimatedStyle(() => ({
    height: Math.max(compact, full - scrollY.get()),
  }));

  // Follows the alarms down when they are pulled past the top
  const contents = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, -scrollY.get()) }],
  }));

  // Scaled around its center, so the move is between the two centers
  const clock = useAnimatedStyle(() => {
    const share = ease(scrollY.get(), 0, distance);
    const size = mix(clockSize, smallSize, share);
    const right = mix(clockRight, smallRight, share);
    const newTop = mix(clockTop, smallTop, share);
    return {
      transform: [
        { translateX: clockRight - right + (clockSize - size) / 2 },
        { translateY: newTop - clockTop - (clockSize - size) / 2 },
        { scale: size / clockSize },
      ],
    };
  });

  const intro = useAnimatedStyle(() => ({
    transform: [{ scale: mix(1, SMALL_INTRO, ease(scrollY.get(), 0, distance)) }],
  }));

  const headline = useAnimatedStyle(() => {
    const share = ease(scrollY.get(), 0, distance);
    return {
      transform: [{ translateY: -INTRO_LINE_HEIGHT * introScale * (1 - SMALL_INTRO) * share }],
    };
  });

  const { face, gazeX, gazeY, tilt, poke } = antics;
  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));

  const parts = headlineParts(next ? describeWait(next.at.getTime() - now.getTime()) : null);

  return (
    <Animated.View
      style={[styles.header, { backgroundColor: colors.background }, frame]}
      pointerEvents="box-none"
    >
      <Animated.View style={[styles.contents, contents]} pointerEvents="none">
        <Animated.View style={[styles.clock, { top: clockTop, right: clockRight }, clock]}>
          <Animated.View style={shake}>
            <ClockFace
              mood={face ?? (next && !isNight(now) ? 'awake' : 'asleep')}
              gaze={{ x: gazeX, y: gazeY }}
              hour={(next?.at ?? now).getHours()}
              minute={(next?.at ?? now).getMinutes()}
              size={clockSize}
            />
          </Animated.View>
        </Animated.View>
        {/* Not when the app opens, only when another alarm is next or none is left */}
        <LayoutAnimationConfig skipEntering>
          <Animated.View
            key={next?.alarm.id ?? 'none'}
            entering={FadeIn.duration(250).delay(150)}
            exiting={FadeOut.duration(150)}
            accessible
            accessibilityRole="header"
            style={[styles.text, { top: paddingTop }]}
          >
            <Animated.View style={[styles.origin, intro]}>
              <Text
                style={[styles.intro, { color: colors.text }]}
                maxFontSizeMultiplier={INTRO_MAX_SCALE}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {next ? 'Next alarm in' : 'Every alarm is off'}
              </Text>
            </Animated.View>
            <Animated.View style={[styles.headlineBox, headline]}>
              <Headline
                parts={parts}
                color={colors.text}
                lineHeight={HEADLINE.lineHeight * headlineScale}
                scrollY={scrollY}
                distance={distance}
              />
            </Animated.View>
          </Animated.View>
        </LayoutAnimationConfig>
      </Animated.View>
      {isCollapsed && (
        <ClockTarget size={smallSize} top={smallTop} right={smallRight} onPress={poke} />
      )}
    </Animated.View>
  );
}

interface HeadlineProps {
  parts: string[];
  color: string;
  lineHeight: number;
  scrollY: SharedValue<number>;
  distance: number;
}

function Headline({ parts, ...line }: HeadlineProps) {
  const [firstWidth, setFirstWidth] = useState(0);
  return parts.map((part, index) => (
    <HeadlineLine
      key={index}
      index={index}
      // There are never more than two parts
      after={index === 0 ? 0 : firstWidth + WORD_SPACE}
      onWidth={index === 0 ? setFirstWidth : undefined}
      {...line}
    >
      {part}
    </HeadlineLine>
  ));
}

type HeadlineLineProps = Omit<HeadlineProps, 'parts'> & {
  children: string;
  index: number;
  /** How far to the right it goes once it shares the first line, at full size */
  after: number;
  onWidth?: (width: number) => void;
};

/** A line that shrinks, and moves right and then up onto the first one, so that they never cross */
function HeadlineLine({
  children,
  color,
  index,
  after,
  onWidth,
  lineHeight,
  scrollY,
  distance,
}: HeadlineLineProps) {
  const moved = useAnimatedStyle(() => {
    const y = scrollY.get();
    const scale = mix(1, SMALL_HEADLINE, ease(y, 0, distance));
    const up = ease(y, distance / 2, distance);
    return {
      transform: [
        { translateX: after * scale * ease(y, 0, distance / 2) },
        { translateY: index * lineHeight * (scale * (1 - up) - 1) },
        { scale },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.line, styles.origin, moved]}
      onLayout={onWidth && ((event) => onWidth(event.nativeEvent.layout.width))}
    >
      <Text
        style={[styles.headline, { color }]}
        maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {children}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    zIndex: 1,
  },
  contents: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  clock: {
    position: 'absolute',
  },
  text: {
    position: 'absolute',
    left: PAGE_MARGIN,
    width: `${TEXT_SHARE * 100}%`,
  },
  origin: {
    transformOrigin: 'top left',
  },
  headlineBox: {
    marginTop: 2,
  },
  line: {
    alignSelf: 'flex-start',
  },
  intro: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: INTRO_LINE_HEIGHT,
  },
  headline: HEADLINE,
});
