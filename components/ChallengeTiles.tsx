import { Fragment } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { MAX_CHALLENGES } from '@/lib/challenges/choose';
import type { Challenge } from '@/lib/types';
import { AddChallenge, ChallengeTile } from './ChallengeTile';
import { useColorScheme } from './useColorScheme';

const GAP = 8;
const ARROW = 26;
/** The place to add another one */
const ADD = 56;

interface ChallengeTilesProps {
  challenges: Challenge[];
  onChange: (challenges: Challenge[]) => void;
  /** Opens the screen with all challenges */
  onChoose: () => void;
  /** The space they have */
  width: number;
}

/**
 * An alarm's challenges in the order they come, and a place to add one until there are three: side by
 * side, or below each other with large text.
 */
export function ChallengeTiles({ challenges, onChange, onChoose, width }: ChallengeTilesProps) {
  const isRow = useWindowDimensions().fontScale <= 1.3;
  const count = challenges.length;
  const canAdd = count < MAX_CHALLENGES;
  const addWidth = isRow && count > 0 ? ADD : width;
  const tileWidth = isRow ? (width - (count - 1) * GAP - (canAdd ? ADD + GAP : 0)) / count : width;

  const change = (index: number, changed: Challenge | undefined) =>
    onChange(challenges.toSpliced(index, 1, ...(changed ? [changed] : [])));

  return (
    <View style={isRow && styles.row}>
      {challenges.map((challenge, index) => (
        <Fragment key={index}>
          {index > 0 && <Arrow pointsRight={isRow} />}
          <ChallengeTile
            challenge={challenge}
            index={index}
            count={count}
            width={tileWidth}
            onChange={(changed) => change(index, changed)}
            onChoose={onChoose}
          />
        </Fragment>
      ))}
      {canAdd && (
        <View style={count > 0 && (isRow ? styles.addBeside : styles.addBelow)}>
          <AddChallenge isFirst={count === 0} width={addWidth} onPress={onChoose} />
        </View>
      )}
    </View>
  );
}

/** Floats over the gap and the edges of both tiles. VoiceOver gets the order from the tiles. */
function Arrow({ pointsRight }: { pointsRight: boolean }) {
  const colors = Colors[useColorScheme()];

  return (
    <View
      style={[styles.gap, pointsRight ? { width: GAP } : { height: GAP }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.arrow, { backgroundColor: colors.background }]}>
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Path
            d={pointsRight ? 'M2 7h10M8 3l4 4-4 4' : 'M7 2v10M3 8l4 4 4-4'}
            fill="none"
            stroke={colors.text}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  addBeside: {
    marginLeft: GAP,
  },
  addBelow: {
    marginTop: GAP,
  },
  gap: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  arrow: {
    position: 'absolute',
    width: ARROW,
    height: ARROW,
    borderRadius: ARROW / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
