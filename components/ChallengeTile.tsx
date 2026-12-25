import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { codesOf, lacksCode, nameOf } from '@/lib/challenges/scan';
import { describeSetting } from '@/lib/challenges/typing';
import { useTargetsStore } from '@/lib/stores';
import type { Challenge, ChallengeType } from '@/lib/types';
import { ChallengeIcon } from './ChallengeIcon';
import { useColorScheme } from './useColorScheme';

const NAMES: Record<ChallengeType, { title: string }> = {
  math: { title: 'Math' },
  memory: { title: 'Memory' },
  qr: { title: 'Scan' },
  nfc: { title: 'Tap' },
  typing: { title: 'Typing' },
  maze: { title: 'Maze' },
};

interface ChallengeTileProps {
  challenge: Challenge;
  /** Its place in the order, from 0 */
  index: number;
  count: number;
  width: number;
  onPress: () => void;
}

/** One of an alarm's challenges. Pressing it opens its page. */
export function ChallengeTile({ challenge, index, count, width, onPress }: ChallengeTileProps) {
  const { background, text } = Colors[useColorScheme()].challenges[challenge.type];
  const codes = useTargetsStore((state) => state.targets);
  const { title } = NAMES[challenge.type];
  const nothing = challenge.type === 'nfc' ? 'no tag' : 'no code';
  const detail = lacksCode(challenge, codes)
    ? nothing
    : nameOf(codesOf(challenge, codes)) || describeSetting(challenge);

  // Too little room for the icon beside the words, so it goes above them
  const isNarrow = width < 150;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.tile,
        { width, backgroundColor: background },
        isNarrow && styles.narrow,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 1 ? `${index + 1} of ${count}, ${title}` : title}
      accessibilityValue={{ text: detail }}
    >
      <ChallengeIcon type={challenge.type} size={30} color={text} />
      <View style={!isNarrow && styles.words}>
        {/* One line each, so that a word never breaks in the middle */}
        <Text style={[styles.title, { color: text }]} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        <Text style={[styles.detail, { color: text }]} numberOfLines={1} adjustsFontSizeToFit>
          {detail}
        </Text>
      </View>
    </Pressable>
  );
}

interface AddChallengeProps {
  /** Without any challenge yet, it says what happens instead */
  isFirst: boolean;
  width: number;
  onPress: () => void;
}

/** An empty place for a challenge */
export function AddChallenge({ isFirst, width, onPress }: AddChallengeProps) {
  const colors = Colors[useColorScheme()];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.tile,
        styles.empty,
        { width, borderColor: colors.unfilled },
        width < 150 && styles.centered,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={isFirst ? 'Add a challenge' : 'Add another challenge'}
    >
      <Svg width={22} height={22} viewBox="0 0 22 22">
        <Path d="M11 3v16M3 11h16" stroke={colors.text} strokeWidth={3} strokeLinecap="round" />
      </Svg>
      {width >= 150 && (
        <View style={styles.words}>
          <Text style={[styles.title, { color: colors.text }]}>
            {isFirst ? 'Add a challenge' : 'Add another'}
          </Text>
          {isFirst && (
            <Text style={[styles.detail, { color: colors.text }]}>Or just press Stop</Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  empty: {
    // As high as the challenges beside it
    flexGrow: 1,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  centered: {
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  pressed: {
    opacity: 0.6,
  },
  narrow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
  },
  words: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  detail: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
});
