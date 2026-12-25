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
import Svg, { Circle, Path } from 'react-native-svg';

import Colors, { Brand } from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import {
  createMaze,
  findPath,
  MAZE_SIZES,
  moveTo,
  partsDone,
  wallsPath,
} from '@/lib/challenges/maze';
import { CLOCK_EMPTY, ClockFace } from '../ClockFace';
import { useColorScheme } from '../useColorScheme';
import { useNow } from '../useNow';
import { Detour } from './Detour';
import type { ChallengeProps } from './types';

const WALL = 6;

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

/** Drag the clock through the maze to the dot. Sums for anyone who can't. */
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

  const drag = ({ nativeEvent }: GestureResponderEvent) => {
    if (at.current === goal) return;
    const column = Math.floor(nativeEvent.locationX / size);
    const row = Math.floor(nativeEvent.locationY / size);
    if (column < 0 || column >= columns || row < 0 || row >= rows) return;

    const next = moveTo(maze, at.current, row * columns + column);
    if (next === at.current) return;
    at.current = next;
    setCell(next);
    Haptics.selectionAsync().catch(console.error);

    const parts = partsDone(solution, findPath(maze, 0, next));
    while (reported.current < parts) {
      reported.current += 1;
      onStep();
    }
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
  const here = center(cell);

  return (
    <View style={styles.maze}>
      <View style={styles.room} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout)}>
        {size > 0 && (
          <View
            style={{ width, height }}
            onStartShouldSetResponder={() => true}
            onResponderGrant={drag}
            onResponderMove={drag}
            // Or the screen could take the drag for a swipe back
            onResponderTerminationRequest={() => false}
            accessible
            accessibilityLabel="Maze"
          >
            {/* Touches go to the board, so that they are measured from its corner */}
            <View pointerEvents="none">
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
              <View style={[styles.clock, { left: here.x - clock / 2, top: here.y - clock / 2 }]}>
                <ClockFace
                  mood={done === total ? 'awake' : 'oneEyeOpen'}
                  hour={now.getHours()}
                  minute={now.getMinutes()}
                  size={clock}
                />
              </View>
            </View>
          </View>
        )}
      </View>
      <Text style={[styles.hint, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
        Drag the clock to the blue dot.
      </Text>
      <Pressable
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        onPress={() => onFallback('cannotDrag')}
        accessibilityRole="button"
      >
        <Text style={[styles.linkText, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
          Can’t drag? Solve five sums instead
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
