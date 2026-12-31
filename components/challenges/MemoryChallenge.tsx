import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import Colors from '@/constants/Colors';
import { isWideWindow } from '@/constants/Layout';
import {
  closeCards,
  createDeck,
  flipCard,
  GRIDS,
  LOOK_MS,
  NEW_GAME,
  type MemoryGame,
  type Picture,
} from '@/lib/challenges/memory';
import { DoubleVision } from '../DoubleVision';
import { tap } from '../tap';
import { useColorScheme } from '../useColorScheme';
import { CardPicture } from './CardPicture';
import type { ChallengeProps } from './types';

const GAP = 12;

/** Find the pairs. The headline gets sharper with each one. */
export function MemoryChallenge({ challenge, done, total, onStep, onMistake }: ChallengeProps) {
  const { wake } = Colors[useColorScheme()];
  const window = useWindowDimensions();

  const [deck] = useState(() => createDeck(challenge.level));
  const [game, setGame] = useState(NEW_GAME);
  // Two quick taps can both come before the screen has updated
  const latest = useRef(game);
  const change = useCallback((next: MemoryGame) => {
    latest.current = next;
    setGame(next);
  }, []);

  useEffect(() => {
    if (game.open.length < 2) return;
    let isOver = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // With a screen reader they stay until the next card, because finding your way takes longer
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then((isReading) => {
        if (isReading || isOver) return;
        timer = setTimeout(() => change(closeCards(latest.current)), LOOK_MS);
      });
    return () => {
      isOver = true;
      clearTimeout(timer);
    };
  }, [game, change]);

  const flip = (card: number) => {
    const before = latest.current;
    const next = flipCard(deck, before, card);
    if (next === before) return;

    AccessibilityInfo.announceForAccessibility(deck[card]);
    change(next);
    if (next.found.length > before.found.length) {
      onStep(); // Has a haptic of its own
      return;
    }
    tap();
    if (next.open.length === 2) onMistake();
  };

  // On its side in a wide window, like on an open iPhone Duo
  const isWide = isWideWindow(window);
  const grid = GRIDS[challenge.level];
  const columns = isWide ? grid.rows : grid.columns;
  const rows = isWide ? grid.columns : grid.rows;
  // Cards stay about square on a large screen
  const cardSize = Math.min(window.width, window.height) >= 600 ? 168 : 124;
  const maxWidth = columns * cardSize + (columns - 1) * GAP;

  return (
    <View style={styles.memory}>
      <DoubleVision size={isWide ? 34 : 44} blur={8 * (1 - done / total)} color={wake.text}>
        {done === total ? 'All found' : 'Find the pairs'}
      </DoubleVision>
      <View style={[styles.board, { maxWidth }]}>
        {Array.from({ length: rows }, (_, row) => (
          <View key={row} style={[styles.row, { maxHeight: cardSize }]}>
            {deck.slice(row * columns, (row + 1) * columns).map((picture, column) => {
              const card = row * columns + column;
              return (
                <Card
                  key={card}
                  picture={picture}
                  name={`Card ${card + 1}`}
                  isOpen={game.open.includes(card)}
                  isFound={game.found.includes(card)}
                  onPress={() => flip(card)}
                />
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

interface CardProps {
  picture: Picture;
  name: string;
  isOpen: boolean;
  isFound: boolean;
  onPress: () => void;
}

function Card({ picture, name, isOpen, isFound, onPress }: CardProps) {
  const { cards } = Colors[useColorScheme()].wake;
  const isUp = isOpen || isFound;

  const turned = useSharedValue(isUp ? 1 : 0);
  useEffect(() => {
    turned.set(withTiming(isUp ? 1 : 0, { duration: 180 }));
  }, [isUp, turned]);
  // Gets thin and wide again, and changes sides when it is thinnest
  const card = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(0.02, Math.abs(1 - 2 * turned.get())) }],
  }));
  const front = useAnimatedStyle(() => ({ opacity: turned.get() > 0.5 ? 1 : 0 }));

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={isUp ? `${name}, ${picture}` : `${name}, face down`}
      accessibilityState={{ disabled: isFound }}
    >
      <Animated.View style={[styles.face, { backgroundColor: cards.down }, card]}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.face,
            { backgroundColor: isFound ? cards.found : '#FFFFFF' },
            front,
          ]}
        >
          {/* Not there while it is face down, or it could be found without playing */}
          {isUp && <CardPicture picture={picture} />}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  memory: {
    flex: 1,
    paddingTop: 8,
  },
  board: {
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    alignSelf: 'center',
    gap: GAP,
    paddingTop: 16,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: GAP,
  },
  card: {
    flex: 1,
  },
  face: {
    flex: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
