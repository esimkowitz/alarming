import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import Colors, { Brand } from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import {
  createMaze,
  findPath,
  MAZE_SIZES,
  partsDone,
  slide,
  swipe,
  wallsPath,
  type Point,
  type Side,
} from '@/lib/challenges/maze';
import { CLOCK_EMPTY, ClockFace } from '../ClockFace';
import { useColorScheme } from '../useColorScheme';
import { useNow } from '../useNow';
import { Detour } from './Detour';
import type { ChallengeProps } from './types';

const WALL = 6;
/** How long the clock takes to slide to where a swipe sends it */
const GLIDE_MS = 120;

function useScreenReader(): boolean | null {
  const [isOn, setIsOn] = useState<boolean | null>(null);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then(setIsOn);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setIsOn);
    return () => listener.remove();
  }, []);
  return isOn;
}

/** Swipe the clock through the maze to the dot. Sums for anyone who can't. */
export function MazeChallenge(props: ChallengeProps) {
  const isReading = useScreenReader();

  // Not known for a moment
  if (isReading === null) return null;
  if (isReading) {
    return (
      <Detour
        headline="Sums instead?"
        text="The maze can’t be played with VoiceOver or another screen reader."
        onSums={() => props.onFallback('screenReader')}
      />
    );
  }
  return <Board {...props} />;
}

function Board({ challenge, done, total, onStep, onFallback }: ChallengeProps) {
  const { wake } = Colors[useColorScheme()];
  const now = useNow();
  const { columns, rows } = MAZE_SIZES[challenge.level];
  const [maze] = useState(() => createMaze(columns, rows, Math.floor(Math.random() * 2 ** 32)));
  const [solution] = useState(() => findPath(maze, 0, columns * rows - 1));
  const goal = columns * rows - 1;

  const [room, setRoom] = useState({ width: 0, height: 0 });
  // The frame's line is half outside the board
  const size = Math.floor(Math.min((room.width - WALL) / columns, (room.height - WALL) / rows));
  const width = columns * size;
  const height = rows * size;

  const [cell, setCell] = useState(0);
  // Moves can come faster than the screen updates
  const at = useRef(0);
  const reported = useRef(0);

  // In cells, not points, so that nothing glides when the board changes size
  const column = useSharedValue(0);
  const row = useSharedValue(0);
  // The one finger that is followed
  const touch = useRef<{
    id: GestureResponderEvent['nativeEvent']['identifier'];
    anchor: Point;
    last: Side | null;
  } | null>(null);

  const move = (side: Side) => {
    if (at.current === goal) return;
    const next = slide(maze, at.current, side);
    if (next === at.current) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(console.error);
      return;
    }
    at.current = next;
    setCell(next);
    column.set(withTiming(next % columns, { duration: GLIDE_MS }));
    row.set(withTiming(Math.floor(next / columns), { duration: GLIDE_MS }));
    Haptics.selectionAsync().catch(console.error);

    const parts = partsDone(solution, findPath(maze, 0, next));
    while (reported.current < parts) {
      reported.current += 1;
      onStep();
    }
  };

  const startSwipe = ({ nativeEvent }: GestureResponderEvent) => {
    const { identifier, pageX, pageY } = nativeEvent;
    touch.current = { id: identifier, anchor: { x: pageX, y: pageY }, last: null };
  };

  const followSwipe = ({ nativeEvent }: GestureResponderEvent) => {
    const { identifier, pageX, pageY } = nativeEvent;
    const finger = touch.current;
    if (finger?.id !== identifier) return;

    const { side, anchor } = swipe(finger.anchor, { x: pageX, y: pageY }, finger.last);
    finger.anchor = anchor;
    if (side === null) return;
    finger.last = side;
    move(side);
  };

  const center = (of: number) => ({
    x: ((of % columns) + 0.5) * size,
    y: (Math.floor(of / columns) + 0.5) * size,
  });
  const trail = findPath(maze, 0, cell)
    .map((each, index) => {
      const { x, y } = center(each);
      return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
    })
    .join('');
  // As wide as the cell, without the empty space around the drawing
  const clock = size / (1 - 2 * CLOCK_EMPTY.side);
  const clockStyle = useAnimatedStyle(() => ({
    left: (column.get() + 0.5) * size - clock / 2,
    top: (row.get() + 0.5) * size - clock / 2,
  }));

  return (
    <View style={styles.maze}>
      {/* A swipe counts anywhere here, not only on the board */}
      <View
        style={styles.swipes}
        onStartShouldSetResponder={() => true}
        onResponderGrant={startSwipe}
        onResponderMove={followSwipe}
        // Or the screen could take the swipe for its own
        onResponderTerminationRequest={() => false}
      >
        <View style={styles.room} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout)}>
          {size > 0 && (
            <View style={{ width, height }} accessible accessibilityLabel="Maze">
              <Svg
                // Room for the outer half of the frame, which would otherwise be cut off
                width={width + WALL}
                height={height + WALL}
                viewBox={`${-WALL / 2} ${-WALL / 2} ${width + WALL} ${height + WALL}`}
                style={styles.drawing}
              >
                {cell !== 0 && (
                  <Path
                    d={trail}
                    fill="none"
                    stroke={Brand.red}
                    strokeWidth={size / 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <Circle
                  {...{ cx: center(goal).x, cy: center(goal).y }}
                  r={size * 0.3}
                  fill={wake.ghosts[1]}
                />
                <Path
                  d={wallsPath(maze, size)}
                  fill="none"
                  stroke={wake.text}
                  strokeWidth={WALL}
                  strokeLinecap="round"
                />
              </Svg>
              <Animated.View style={[styles.clock, clockStyle]}>
                <ClockFace
                  mood={done === total ? 'awake' : 'oneEyeOpen'}
                  hour={now.getHours()}
                  minute={now.getMinutes()}
                  size={clock}
                />
              </Animated.View>
            </View>
          )}
        </View>
        <Text style={[styles.hint, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
          Swipe to move the clock to the blue dot.
        </Text>
      </View>
      <Pressable
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        onPress={() => onFallback('cannotDrag')}
        accessibilityRole="button"
      >
        <Text style={[styles.linkText, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
          Can’t swipe? Solve five sums instead
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  maze: {
    flex: 1,
    paddingTop: 16,
  },
  swipes: {
    flex: 1,
  },
  room: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawing: {
    margin: -WALL / 2,
  },
  clock: {
    position: 'absolute',
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 16,
  },
  link: {
    minHeight: 48,
    justifyContent: 'center',
  },
  linkText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
