import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { Challenge, ChallengeLevel, ChallengeType } from '@/lib/types';
import { ChallengeIcon } from './ChallengeIcon';
import { CHALLENGE_KINDS } from './challenges';
import { PopupMenu, type MenuSection } from './ui';
import { useColorScheme } from './useColorScheme';

const NAMES: Record<ChallengeType, { title: string; detail?: string }> = {
  math: { title: 'Math' },
  memory: { title: 'Memory' },
  qr: { title: 'Scan', detail: 'a code' },
  nfc: { title: 'Tap', detail: 'a tag' },
};

const LEVELS: Record<ChallengeLevel, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

const hasLevel = (type: ChallengeType) => type === 'math' || type === 'memory';

interface ChallengeTileProps {
  challenge: Challenge;
  /** Its place in the order, from 0 */
  index: number;
  count: number;
  /** The menu around it would shrink it to its words */
  width: number;
  /** Undefined to remove it */
  onChange: (challenge: Challenge | undefined) => void;
  /** Opens the screen with all challenges */
  onChoose: () => void;
}

/** One of an alarm's challenges. Pressing it opens the system's menu with its level and more. */
export function ChallengeTile({
  challenge,
  index,
  count,
  width,
  onChange,
  onChoose,
}: ChallengeTileProps) {
  const router = useRouter();
  const { background, text } = Colors[useColorScheme()].challenges[challenge.type];
  const { title, detail = challenge.level } = NAMES[challenge.type];

  // Too little room for the icon beside the words, so it goes above them
  const isNarrow = width < 150;

  const select = (id: string) => {
    if (id === 'remove') onChange(undefined);
    else if (id === 'choose') onChoose();
    else if (id === 'try') {
      router.push({ pathname: '/alarm/try', params: { challenge: JSON.stringify(challenge) } });
    } else onChange({ ...challenge, level: id as ChallengeLevel });
  };

  return (
    <PopupMenu
      label={count > 1 ? `${index + 1} of ${count}, ${title}` : title}
      value={detail}
      sections={menu(challenge)}
      onSelect={select}
    >
      <View
        style={[styles.tile, { width, backgroundColor: background }, isNarrow && styles.narrow]}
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
      </View>
    </PopupMenu>
  );
}

function menu({ type, level }: Challenge): MenuSection[] {
  const sections: MenuSection[] = [];
  if (hasLevel(type)) {
    sections.push({
      title: 'Level',
      options: Object.entries(LEVELS).map(([value, label]) => ({ value, label })),
      selected: level,
    });
  }
  if (CHALLENGE_KINDS[type].isBuilt) {
    sections.push({ options: [{ value: 'try', label: 'Try it' }] });
  }
  sections.push({
    options: [
      { value: 'choose', label: 'Change challenges' },
      { value: 'remove', label: 'Remove' },
    ],
  });
  return sections;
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
