import { useRouter } from 'expo-router';

import { ChallengeIcon } from '@/components/ChallengeIcon';
import { ChoiceList } from '@/components/ChoiceList';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { placeOf } from '@/lib/challenges/choose';
import { CHALLENGE_INFO } from '@/lib/challenges/info';
import { canReadTags } from '@/lib/codes/readTag';
import { useChallengeChoiceStore } from '@/lib/stores/challengeChoice';
import type { ChallengeType } from '@/lib/types';

const TYPES: ChallengeType[] = [
  'math',
  'qr',
  'memory',
  ...(canReadTags ? ['nfc' as const] : []),
  'typing',
  'maze',
];

/** All challenges. Each one opens its own page, which adds it to the alarm. */
export default function ChallengesScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const chosen = useChallengeChoiceStore((state) => state.choice)?.challenges ?? [];

  return (
    <ChoiceList
      headline="What gets you out of bed?"
      hint="An alarm can have up to three."
      choices={TYPES.map((type) => ({
        key: type,
        icon: (color) => <ChallengeIcon type={type} size={40} color={color} />,
        title: CHALLENGE_INFO[type].name,
        description: CHALLENGE_INFO[type].description,
        note: placeOf(chosen, type),
        colors: colors.challenges[type],
        onPress: () =>
          router.push({ pathname: '/alarm/challenge', params: { type, from: 'list' } }),
      }))}
    />
  );
}
