import { useState } from 'react';

import { codesOf, nameOf } from '@/lib/challenges/scan';
import { canReadTags } from '@/lib/codes/readTag';
import { useTargetsStore } from '@/lib/stores/targets';
import { Detour } from './Detour';
import { Tapping } from './Tapping';
import type { ChallengeProps } from './types';

/** Get up, go to the tag and hold the phone to it. Without the tag or NFC, sums take its place. */
export function TagChallenge({
  challenge,
  done,
  total,
  onStep,
  onMistake,
  onFallback,
}: ChallengeProps) {
  const tags = codesOf(
    challenge,
    useTargetsStore((state) => state.targets)
  );
  const [isOff, setIsOff] = useState(!canReadTags);
  const [isMissing, setIsMissing] = useState(false);
  const name = nameOf(tags);

  if (tags.length === 0) {
    return (
      <Detour
        headline="There’s no tag to tap"
        text="Solve five sums and we’ll call it a morning. You can choose a tag later."
        onSums={() => onFallback('noTagLeft')}
      />
    );
  }
  if (isOff) {
    return (
      <Detour
        headline="Tags can’t be read"
        text={`This device can’t read the tag for ${name}. Solve five sums instead.`}
        onSums={() => onFallback('nfcOff')}
      />
    );
  }
  if (isMissing) {
    return (
      <Detour
        headline="Can’t tap the tag?"
        text="If it’s gone or won’t read, solve five sums and we’ll call it a morning."
        onSums={() => onFallback('tagMissing')}
        link={{ title: 'Try the tag again', onPress: () => setIsMissing(false) }}
      />
    );
  }
  return (
    <Tapping
      name={name}
      isFound={done === total}
      isRight={(value) => tags.some((tag) => tag.value === value)}
      onFound={onStep}
      onWrong={onMistake}
      onMissing={() => setIsMissing(true)}
      onUnavailable={() => setIsOff(true)}
      onSums={() => onFallback('nfcOff')}
    />
  );
}
