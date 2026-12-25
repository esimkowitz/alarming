import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  type ScrollHandlerProcessed,
  type SharedValue,
  useAnimatedReaction,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { Alarm } from '@/lib/types';
import { AlarmBand } from './AlarmBand';
import { confirmDeleteAlarm } from './confirmDeleteAlarm';
import { useColorScheme } from './useColorScheme';

/** Of the Delete button that a swipe uncovers on iPhone */
const BUTTON_WIDTH = 96;
/** How far of the width a row has to be swiped on iPhone to ask to delete it, without the button */
const FULL_SWIPE_SHARE = 0.5;
/** How far of the width a row has to be swiped on Android to ask to delete it */
const DISMISS_SHARE = 0.4;
/** The delete icon of Material Symbols */
const TRASH_PATH = 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z';

interface AlarmListProps {
  alarms: Alarm[];
  now: Date;
  /** Scrolls with the alarms, under the header that lies over the list, and takes its room */
  header: React.ReactElement;
  /** How far the list scrolls to make that header small. It never rests in between. */
  collapseDistance: number;
  onScroll: ScrollHandlerProcessed<Record<string, unknown>>;
  /** Room below the last alarm, so that it scrolls clear of what covers the page */
  bottomPadding: number;
  onToggle: (id: string) => void;
  onPress: (id: string) => void;
  onDelete: (id: string) => void;
}

/**
 * The alarms, each of which can be swiped to delete it. On iPhone that uncovers a Delete button as
 * high as the row, and a long swipe asks to delete at once. On Android it is Material's swipe to
 * dismiss.
 */
export function AlarmList({
  alarms,
  header,
  collapseDistance,
  onScroll,
  bottomPadding,
  ...row
}: AlarmListProps) {
  /** The one row that is open, so that opening another closes it */
  const openRowRef = useRef<SwipeableMethods>(null);

  return (
    <GestureHandlerRootView style={styles.list}>
      <Animated.FlatList
        data={alarms}
        keyExtractor={(alarm) => alarm.id}
        renderItem={({ item }) => <SwipeableBand alarm={item} openRowRef={openRowRef} {...row} />}
        ListHeaderComponent={header}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToOffsets={[0, collapseDistance]}
        snapToEnd={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: bottomPadding }}
      />
    </GestureHandlerRootView>
  );
}

type SwipeableBandProps = Pick<AlarmListProps, 'now' | 'onToggle' | 'onPress' | 'onDelete'> & {
  alarm: Alarm;
  openRowRef: React.RefObject<SwipeableMethods | null>;
};

function SwipeableBand({ alarm, openRowRef, onPress, onDelete, ...band }: SwipeableBandProps) {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const swipeable = useRef<SwipeableMethods>(null);
  const isOpen = useRef(false);
  /** Where the row is, to tell a long swipe from a short one when it is let go */
  const translationRef = useRef<SharedValue<number>>(null);
  const isAndroid = Platform.OS === 'android';

  /** How far a swipe on iPhone has to go to ask to delete */
  const fullSwipe = window.width * FULL_SWIPE_SHARE;
  const close = () => swipeable.current?.close();
  const ask = () => confirmDeleteAlarm(alarm, () => onDelete(alarm.id), close);
  const buttonWidth = isAndroid ? window.width : BUTTON_WIDTH + insets.right;

  const renderDelete = (_: SharedValue<number>, translation: SharedValue<number>) => {
    translationRef.current = translation;
    return (
      <Pressable
        style={[styles.behind, { width: buttonWidth }]}
        onPress={ask}
        accessibilityRole="button"
        accessibilityLabel="Delete"
      >
        {!isAndroid && <FullSwipeHaptic translation={translation} distance={fullSwipe} />}
        {/* Reaches under the row, so that no page shows when it is pulled further than the button */}
        <View style={[styles.fill, { width: window.width, backgroundColor: colors.destructive }]} />
        <View style={[styles.button, !isAndroid && { marginRight: insets.right }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d={TRASH_PATH} fill={colors.background} />
          </Svg>
          {!isAndroid && (
            <Text style={[styles.title, { color: colors.background }]} maxFontSizeMultiplier={1.4}>
              Delete
            </Text>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      rightThreshold={isAndroid ? window.width * DISMISS_SHARE : BUTTON_WIDTH / 2}
      overshootRight={!isAndroid}
      // The row follows the finger past the button, as a long swipe needs
      overshootFriction={1}
      renderRightActions={renderDelete}
      onSwipeableWillOpen={() => {
        if (openRowRef.current !== swipeable.current) openRowRef.current?.close();
        openRowRef.current = swipeable.current;
        isOpen.current = true;
        const swiped = -(translationRef.current?.value ?? 0);
        if (!isAndroid && swiped > fullSwipe) ask();
      }}
      onSwipeableWillClose={() => {
        isOpen.current = false;
      }}
      // A dismissed row is gone from view, so Android asks at once
      onSwipeableOpen={isAndroid ? ask : undefined}
    >
      <AlarmBand
        alarm={alarm}
        onDelete={onDelete}
        // A tap on an open row only closes it
        onPress={(id) => (isOpen.current ? close() : onPress(id))}
        {...band}
      />
    </ReanimatedSwipeable>
  );
}

const tick = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(console.error);
};

/** Felt as the finger passes the point from which letting go asks to delete */
function FullSwipeHaptic({
  translation,
  distance,
}: {
  translation: SharedValue<number>;
  distance: number;
}) {
  useAnimatedReaction(
    () => -translation.value > distance,
    (isPast, wasPast) => {
      if (isPast && wasPast === false) scheduleOnRN(tick);
    }
  );
  return null;
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  behind: {
    alignItems: 'flex-end',
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
  },
  button: {
    width: BUTTON_WIDTH,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
});
