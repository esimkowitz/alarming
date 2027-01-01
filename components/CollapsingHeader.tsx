import { useEffect, useState } from 'react';
import {
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import type { Mood } from '@/lib/clock/faces';
import {
  clockShare,
  ease,
  fitted,
  joinPath,
  mix,
  roomToClose,
  shadowShare,
  type ShortLine,
  shortForm,
  squeezeShare,
} from '@/lib/utils/collapse';
import { CLOCK_EMPTY } from './ClockFace';
import type { Accessory } from './ClockGear';
import { LivelyClock } from './LivelyClock';
import { type ClockAntics, useClockAntics } from './useClockAntics';
import { useColorScheme } from './useColorScheme';
import { useNow } from './useNow';
import { useTopInset, useWindowControlsWidth } from './useTopInset';

const PAGE_MARGIN = 24;
const HEADER_HEIGHT = 252;
const PADDING_BOTTOM = 20;
/** Of the width between the margins */
const TEXT_SHARE = 0.56;
const INTRO_LINE_HEIGHT = 22;
/** How far each follows the text size set on the phone */
const INTRO_MAX_SCALE = 1.6;
const HEADLINE_MAX_SCALE = 1.2;

const SMALL_INTRO = 14 / 17;
const SMALL_HEADLINE = 28 / 44;
/** Between the two parts of the headline once they share a line, of its size */
const WORD_SPACE = 0.23;
const COMPACT_PADDING_BOTTOM = 8;
/** The least a small header takes below where text can start */
const COMPACT_HEIGHT = 52;

/** Of the small clock, how much stays above the page: its bells and eyes */
const PEEK_SHARE = 0.57;
/** How far a small title moves to the right of the back button */
const BESIDE_BACK = 48;
/** The room a button at the top right of the screen takes from the small clock */
const BUTTON_ROOM = 60;

export interface HeaderShape {
  /** The page has the stack's header over it, with its back button */
  headerHeight?: number;
  hasIntro?: boolean;
  titleSize?: number;
  /** The clock wears headphones, which need more room beside him */
  isBroad?: boolean;
  /** The page has a button at its top right */
  hasButton?: boolean;
}

/** The sizes of a header, which the page under it needs too */
function useHeaderSizes({
  headerHeight,
  hasIntro = false,
  titleSize = 44,
  isBroad = false,
  hasButton = false,
}: HeaderShape) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const topInset = useTopInset();
  const controlsWidth = useWindowControlsWidth();
  const introScale = Math.min(window.fontScale, INTRO_MAX_SCALE);
  const headlineScale = Math.min(window.fontScale, HEADLINE_MAX_SCALE);
  const headline = displayText(titleSize);
  const introHeight = hasIntro ? INTRO_LINE_HEIGHT * introScale : 0;
  const smallHeadline = headline.lineHeight * SMALL_HEADLINE * headlineScale;

  // It leans out of the corner of the screen, except where all of it fits next to the text: on an
  // iPhone Duo, which has its status icons in that corner, and on unfolded phones and tablets.
  const width = window.width - insets.right;
  const hasSideColumn = insets.right > 0;
  const isWhole = hasSideColumn || width >= 600;
  const isPushed = headerHeight !== undefined;
  // Only iPhone draws the stack's header over the page, with room beside the back button
  const isBesideBack = isPushed && Platform.OS === 'ios' && !hasSideColumn;
  const underHeader = Platform.OS === 'ios' && !hasSideColumn ? (headerHeight ?? 0) : 0;

  const paddingTop = isPushed
    ? Math.max(underHeader, Platform.OS === 'ios' ? belowTopEdge(topInset) : 8)
    : belowTopEdge(topInset);

  // Room for one line of intro and two of headline, however many there are now
  const textHeight = introHeight + 2 + 2 * headline.lineHeight * headlineScale;
  const full = isPushed
    ? paddingTop + Math.max(167, textHeight + PADDING_BOTTOM)
    : Math.max(HEADER_HEIGHT, paddingTop + textHeight + PADDING_BOTTOM);

  const textTop = isPushed ? paddingTop + 18 : hasIntro ? paddingTop : paddingTop + 30;
  const smallTextTop = isBesideBack
    ? insets.top + (underHeader - insets.top - smallHeadline) / 2
    : paddingTop;
  const compact = isBesideBack
    ? paddingTop + 10
    : Math.max(
        smallTextTop + introHeight * SMALL_INTRO + smallHeadline + COMPACT_PADDING_BOTTOM,
        // What he wears must stay clear of the status bar
        paddingTop + COMPACT_HEIGHT
      );

  // On an iPhone Duo the status icons are beside it, and elsewhere above it
  const top = hasSideColumn ? 0 : insets.top;
  const edge = hasSideColumn ? 8 : PAGE_MARGIN;
  const besideText = width - PAGE_MARGIN - TEXT_SHARE * (width - 2 * PAGE_MARGIN) - edge;
  const openSize = 232;
  const size = isWhole
    ? Math.min(openSize, HEADER_HEIGHT + 16 - top, besideText / (1 - 2 * CLOCK_EMPTY.side))
    : openSize;
  const lean = isBroad ? -8 : -38;
  // Below a button at the top right, so that his bell does not run into it
  const openTop = isPushed ? paddingTop - (hasButton ? 28 : 40) : insets.top - 8;

  const smallSize = hasButton ? 104 : 132;
  const clock = {
    size,
    top: isWhole ? (top + full - size) / 2 : openTop,
    right: isWhole ? insets.right + edge - size * CLOCK_EMPTY.side : lean,
    smallSize,
    smallTop: compact - PEEK_SHARE * smallSize,
    smallRight:
      insets.right + 16 + (isBroad ? 10 : 0) + (hasButton && !hasSideColumn ? BUTTON_ROOM : 0),
  };

  return {
    full,
    compact,
    distance: full - compact,
    textTop,
    smallTextTop,
    smallTextLeft: isBesideBack ? BESIDE_BACK + controlsWidth : 0,
    introScale,
    headlineScale,
    titleSize,
    hasIntro,
    clock,
  };
}

type HeaderSizes = ReturnType<typeof useHeaderSizes>;

interface HeaderOptions extends HeaderShape {
  /** The page shows no header now, such as while it is side by side. It then starts at its top. */
  isOff?: boolean;
  /** Whether the clock is awake. Asleep, he keeps still, and a tap only makes him peek. */
  isAwake?: boolean;
}

/**
 * A header that gets smaller, and what the page under it needs.
 *
 * @returns `header` for `CollapsingHeader`, `scroll` for the list or scroll view of the page, `space`
 *   to put first in that, and `endRoom` to add to the padding at its end
 */
export function useCollapsingHeader({
  isOff = false,
  isAwake = true,
  ...shape
}: HeaderOptions = {}) {
  const sizes = useHeaderSizes(shape);
  const antics = useClockAntics(isAwake);
  const scrollY = useSharedValue(0);
  useEffect(() => scrollY.set(0), [isOff, scrollY]);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));

  const [viewport, setViewport] = useState(0);
  /** The height of the page, without the room added here */
  const [content, setContent] = useState(0);
  const endRoom = isOff ? 0 : roomToClose(content, viewport, sizes.distance);

  return {
    header: { sizes, scrollY, antics },
    scroll: isOff
      ? undefined
      : {
          onScroll,
          scrollEventThrottle: 16,
          // It never rests between large and small
          snapToOffsets: [0, sizes.distance],
          snapToEnd: false,
          onLayout: (event: LayoutChangeEvent) => setViewport(event.nativeEvent.layout.height),
          onContentSizeChange: (_: number, height: number) => {
            const measured = height - endRoom;
            // Rounding to pixels moves it a little each time the room changes
            setContent((before) => (Math.abs(measured - before) < 1 ? before : measured));
          },
        },
    space: isOff ? null : <HeaderSpace sizes={sizes} onPoke={antics.poke} />,
    endRoom,
  };
}

/** What a page passes on to its list, for the header over it */
export type HeaderScroll = ReturnType<typeof useCollapsingHeader>['scroll'];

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

/**
 * The room a header takes at the top of its page. A tap on the large clock is caught here, in the
 * page, so that a swipe from there still scrolls.
 */
function HeaderSpace({ sizes, onPoke }: { sizes: HeaderSizes; onPoke: () => void }) {
  const { size, top, right } = sizes.clock;
  return (
    <View style={{ height: sizes.full }}>
      <ClockTarget size={size} top={top} right={right} onPress={onPoke} />
    </View>
  );
}

/** What the page gets from `useCollapsingHeader` for its header */
export interface HeaderState {
  sizes: HeaderSizes;
  scrollY: SharedValue<number>;
  antics: ClockAntics;
}

interface CollapsingHeaderProps extends HeaderState {
  /** A small line over the title */
  intro?: string;
  /** The title, in one part, or two that move onto one line as it collapses */
  title: string[];
  /** Fades the text in anew when it changes */
  changeKey?: string;
  /** The face he has when he makes no other */
  mood?: Mood;
  accessory?: Accessory;
  /** The time his hands show, if not the time it is now */
  time?: Date;
}

/**
 * Stays at the top of a page, and gets smaller as it is scrolled, with the clock sinking behind it.
 * It comes before the page, so that VoiceOver reads it first, and is drawn over it.
 */
export function CollapsingHeader({
  sizes,
  scrollY,
  antics,
  intro,
  title,
  changeKey = '',
  mood = 'awake',
  accessory,
  time,
}: CollapsingHeaderProps) {
  const now = useNow();
  const shown = time ?? now;
  const colors = Colors[useColorScheme()];
  const { full, compact, distance, textTop, smallTextTop, smallTextLeft } = sizes;
  const { introScale, headlineScale, titleSize, hasIntro, clock: place } = sizes;
  const { size, top, right, smallSize, smallTop, smallRight } = place;
  const headline = displayText(titleSize);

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

  // Follows the page down when it is pulled past the top
  const contents = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(0, -scrollY.get()) }],
  }));

  // Scaled around its center, so the move is between the two centers
  const clock = useAnimatedStyle(() => {
    const share = clockShare(scrollY.get() / distance);
    const newSize = mix(size, smallSize, share);
    return {
      transform: [
        { translateX: right - mix(right, smallRight, share) + (size - newSize) / 2 },
        { translateY: mix(top, smallTop, share) - top - (size - newSize) / 2 },
        { scale: newSize / size },
      ],
    };
  });

  const text = useAnimatedStyle(() => {
    const share = ease(scrollY.get(), 0, distance);
    return {
      transform: [
        { translateX: smallTextLeft * share },
        { translateY: (smallTextTop - textTop) * share },
      ],
    };
  });

  const introStyle = useAnimatedStyle(() => ({
    transform: [{ scale: mix(1, SMALL_INTRO, ease(scrollY.get(), 0, distance)) }],
  }));

  const headlineBox = useAnimatedStyle(() => {
    const share = ease(scrollY.get(), 0, distance);
    const lifted = hasIntro ? INTRO_LINE_HEIGHT * introScale * (1 - SMALL_INTRO) : 0;
    return { transform: [{ translateY: -lifted * share }] };
  });

  const shadow = useAnimatedStyle(() => ({ opacity: shadowShare(scrollY.get() / distance) }));

  return (
    <>
      <Animated.View
        style={[styles.header, { backgroundColor: colors.background }, frame]}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.contents, contents]} pointerEvents="none">
          <Animated.View style={[styles.clock, { top, right }, clock]}>
            <LivelyClock
              antics={antics}
              mood={mood}
              accessory={accessory}
              hour={shown.getHours()}
              minute={shown.getMinutes()}
              size={size}
            />
          </Animated.View>
          <Animated.View style={[styles.contents, text]}>
            {/* Not when the page opens, only when the text is about something else */}
            <LayoutAnimationConfig skipEntering>
              <Animated.View
                key={changeKey}
                entering={FadeIn.duration(250).delay(150)}
                exiting={FadeOut.duration(150)}
                accessible
                accessibilityRole="header"
                accessibilityLabel={[intro, title.join(' ')].filter(Boolean).join(' ')}
                style={[styles.text, { top: textTop }]}
              >
                {intro !== undefined && (
                  <Animated.View style={[styles.origin, introStyle]}>
                    <Text
                      style={[styles.intro, { color: colors.text }]}
                      maxFontSizeMultiplier={INTRO_MAX_SCALE}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                    >
                      {intro}
                    </Text>
                  </Animated.View>
                )}
                <Animated.View style={[styles.headlineBox, headlineBox]}>
                  <Headline
                    parts={title}
                    color={colors.text}
                    fontSize={titleSize}
                    lineHeight={headline.lineHeight * headlineScale}
                    scrollY={scrollY}
                    distance={distance}
                  />
                </Animated.View>
              </Animated.View>
            </LayoutAnimationConfig>
          </Animated.View>
        </Animated.View>
        {isCollapsed && (
          <ClockTarget size={smallSize} top={smallTop} right={smallRight} onPress={antics.poke} />
        )}
      </Animated.View>
      {/* Of its own, as the header cuts off what is in it, and so that only the shadow fades in */}
      <Animated.View
        style={[styles.header, { boxShadow: colors.headerShadow }, frame, shadow]}
        pointerEvents="none"
      />
    </>
  );
}

interface HeadlineProps {
  parts: string[];
  color: string;
  fontSize: number;
  lineHeight: number;
  scrollY: SharedValue<number>;
  distance: number;
}

/** The width of a line at full size, and what cutting its units short takes off that */
interface LineWidth {
  full: number;
  cut: number;
}

/** The lines of the title. Over two lines, a time cuts its units short as they join: "1d 11h". */
function Headline({ parts, ...line }: HeadlineProps) {
  const [room, setRoom] = useState(0);
  const [first, setFirst] = useState<LineWidth>({ full: 0, cut: 0 });
  const short = shortForm(parts);

  return (
    <View onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      {parts.map((part, index) => (
        <HeadlineLine
          // What was measured of a line in one form says nothing of it in the other
          key={`${index}${short ? 'short' : ''}`}
          index={index}
          short={short?.[index]}
          room={room}
          first={first}
          onWidth={index === 0 ? setFirst : undefined}
          {...line}
        >
          {part}
        </HeadlineLine>
      ))}
    </View>
  );
}

type HeadlineLineProps = Omit<HeadlineProps, 'parts'> & {
  children: string;
  index: number;
  /** The pieces of the line, if its unit gets cut short */
  short?: ShortLine;
  /** How wide the title can be */
  room: number;
  first: LineWidth;
  onWidth?: (width: LineWidth) => void;
};

/** A line that shrinks, and moves below the end of the first one, then up beside it */
function HeadlineLine({
  children,
  color,
  fontSize,
  index,
  short,
  room,
  first,
  onWidth,
  lineHeight,
  scrollY,
  distance,
}: HeadlineLineProps) {
  // One width for a whole line, or one for each piece of a short one
  const [widths, setWidths] = useState([0, 0, 0, 0]);
  const isShort = short !== undefined;
  const full = widths[0] + widths[1] + widths[2] + widths[3];
  const space = isShort ? widths[1] : 0;
  const cut = isShort ? widths[1] + widths[3] : 0;
  useEffect(() => onWidth?.({ full, cut }), [full, cut, onWidth]);

  const measure = (piece: number) => (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    setWidths((all) => all.map((each, at) => (at === piece ? width : each)));
  };

  const moved = useAnimatedStyle(() => {
    const y = scrollY.get();
    const squeeze = squeezeShare(y / distance);
    const scale = mix(1, SMALL_HEADLINE, squeeze);
    const { across, up } = joinPath(y / distance);
    // A whole line makes itself fit, by the size of its letters
    const fit = isShort ? fitted(full, room, squeeze) : 1;
    // Where it ends up, not where the first line ends now, or it would go too far and come back
    const place =
      index === 0 ? 0 : (first.full - first.cut + WORD_SPACE * fontSize) * SMALL_HEADLINE;
    return {
      transform: [
        { translateX: place * across },
        { translateY: index * lineHeight * (scale * (1 - up) - 1) },
        { scale: scale * fit },
      ],
    };
  });

  // The first letter of the unit closes up to the count
  const closedUp = useAnimatedStyle(() => ({
    transform: [{ translateX: -space * squeezeShare(scrollY.get() / distance) }],
  }));

  // The rest of it follows, and is gone before the line has finished shortening
  const dropped = useAnimatedStyle(() => {
    const squeeze = squeezeShare(scrollY.get() / distance);
    return {
      opacity: Math.max(0, 1 - 1.6 * squeeze),
      transform: [{ translateX: -space * squeeze }],
    };
  });

  const text = (content: string) => (
    <Text
      style={[displayText(fontSize), { color }]}
      maxFontSizeMultiplier={HEADLINE_MAX_SCALE}
      numberOfLines={1}
      adjustsFontSizeToFit={!isShort}
    >
      {content}
    </Text>
  );

  if (!short) {
    return (
      <Animated.View style={[styles.line, styles.origin, moved]} onLayout={measure(0)}>
        {text(children)}
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.line, styles.origin, styles.pieces, moved]}>
      <View onLayout={measure(0)}>{text(short.count)}</View>
      <View onLayout={measure(1)}>{text(short.space)}</View>
      <Animated.View style={closedUp} onLayout={measure(2)}>
        {text(short.initial)}
      </Animated.View>
      <Animated.View style={dropped} onLayout={measure(3)}>
        {text(short.rest)}
      </Animated.View>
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
  pieces: {
    flexDirection: 'row',
  },
  intro: {
    fontFamily: Fonts.semibold,
    fontSize: 17,
    lineHeight: INTRO_LINE_HEIGHT,
  },
});
