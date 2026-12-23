import { StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { Challenge, ChallengeLevel, ChallengeType } from '@/lib/types';
import { ChallengeIcon } from './ChallengeIcon';
import { PopupMenu, type MenuSection } from './ui';
import { useColorScheme } from './useColorScheme';

const CHALLENGES: Record<ChallengeType, { choice: string; title: string; detail?: string }> = {
  math: { choice: 'Math', title: 'Math' },
  memory: { choice: 'Memory', title: 'Memory' },
  qr: { choice: 'Scan a code', title: 'Scan', detail: 'a code' },
  nfc: { choice: 'Tap a tag', title: 'Tap', detail: 'a tag' },
};
const TYPES = Object.keys(CHALLENGES) as ChallengeType[];

const LEVELS: Record<ChallengeLevel, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

const hasLevel = (type: ChallengeType) => type === 'math' || type === 'memory';

interface ChallengeTileProps {
  challenge?: Challenge;
  /** Its place in the order, from 0 */
  index: number;
  count: number;
  /** The menu around it would shrink it to its words */
  width: number;
  /** Undefined for no challenge */
  onChange: (challenge: Challenge | undefined) => void;
}

/** A challenge to stop the alarm with. Pressing it opens the system's menu to choose one and its level. */
export function ChallengeTile({ challenge, index, count, width, onChange }: ChallengeTileProps) {
  const colors = Colors[useColorScheme()];
  const { background, text } = challenge
    ? colors.tiles[index % colors.tiles.length]
    : { background: undefined, text: colors.text };

  // Too little room for the icon beside the words, so it goes above them
  const isNarrow = width < 150;

  const title = challenge ? CHALLENGES[challenge.type].title : 'Add a challenge';
  const detail = challenge
    ? (CHALLENGES[challenge.type].detail ?? challenge.level)
    : 'Or just press Stop';

  const choose = (id: string) => {
    if (id === 'none') return onChange(undefined);
    const [kind, value] = id.split(':');
    if (kind === 'level' && challenge) {
      onChange({ ...challenge, level: value as ChallengeLevel });
    } else if (kind === 'type' && value !== challenge?.type) {
      onChange({
        type: value as ChallengeType,
        level: challenge?.level ?? 'easy',
        targetIds: [],
      });
    }
  };

  return (
    <PopupMenu
      label={count > 1 ? `${index + 1} of ${count}, ${title}` : title}
      value={detail}
      sections={menu(challenge)}
      onSelect={choose}
    >
      <View
        style={[
          styles.tile,
          { width },
          isNarrow && styles.narrow,
          challenge
            ? { backgroundColor: background, borderColor: background, borderStyle: 'solid' }
            : { borderColor: colors.unfilled, borderStyle: 'dashed' },
        ]}
      >
        {challenge && <ChallengeIcon type={challenge.type} size={30} color={text} />}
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

function menu(challenge: Challenge | undefined): MenuSection[] {
  const types = TYPES.map((type) => ({ value: `type:${type}`, label: CHALLENGES[type].choice }));
  if (!challenge) return [{ options: types }];

  const sections: MenuSection[] = [
    {
      title: 'Challenge',
      options: [...types, { value: 'none', label: 'None' }],
      selected: `type:${challenge.type}`,
    },
  ];
  if (hasLevel(challenge.type)) {
    sections.push({
      title: 'Level',
      options: Object.entries(LEVELS).map(([level, label]) => ({ value: `level:${level}`, label })),
      selected: `level:${challenge.level}`,
    });
  }
  return sections;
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
    borderWidth: 2,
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
