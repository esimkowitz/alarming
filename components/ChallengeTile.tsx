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
  /** Undefined for no challenge */
  onChange: (challenge: Challenge | undefined) => void;
}

/** A challenge to stop the alarm with. Pressing it opens the system's menu to choose one and its level. */
export function ChallengeTile({ challenge, index, onChange }: ChallengeTileProps) {
  const colors = Colors[useColorScheme()];
  const { background, text } = challenge
    ? colors.tiles[index % colors.tiles.length]
    : { background: undefined, text: colors.text };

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
      label={title}
      value={detail}
      sections={menu(challenge)}
      onSelect={choose}
      style={styles.menu}
    >
      <View
        style={[
          styles.tile,
          challenge
            ? { backgroundColor: background, borderColor: background, borderStyle: 'solid' }
            : { borderColor: colors.unfilled, borderStyle: 'dashed' },
        ]}
      >
        {challenge && <ChallengeIcon type={challenge.type} size={30} color={text} />}
        <View style={styles.words}>
          <Text style={[styles.title, { color: text }]}>{title}</Text>
          <Text style={[styles.detail, { color: text }]}>{detail}</Text>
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
  menu: {
    flex: 1,
  },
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
