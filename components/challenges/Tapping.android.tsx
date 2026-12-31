import { startTrip } from 'expo-alarm';
import { useEffect, useState } from 'react';

import { BigButton } from '../BigButton';
import { wrong } from '../tap';
import { LOCKED_ADVICE, openNfcSettings, unlockToRead, useTagReader } from '../useTagReader';
import { Detour } from './Detour';
import { TagPage } from './TagPage';
import type { TappingProps } from './Tapping';

/** The time runs on in the system's settings, so ask for a little more first. */
const turnOnNfc = () => void startTrip().then(openNfcSettings).catch(console.error);

/** Android has no sheet for this. The page itself reads, for as long as it is there. */
export function Tapping({
  name,
  isFound,
  isRight,
  onFound,
  onWrong,
  onMissing,
  onUnavailable,
  onSums,
}: TappingProps) {
  const [isWrong, setIsWrong] = useState(false);
  const state = useTagReader(!isFound, (value) => {
    if (value && isRight(value)) {
      onFound();
      return;
    }
    setIsWrong(true);
    onWrong();
    wrong();
  });

  const isLocked = state === 'locked';
  // By itself the first time, as there is no way around it
  useEffect(() => {
    if (isLocked) unlockToRead();
  }, [isLocked]);

  const isMissing = state === 'missing';
  useEffect(() => {
    if (isMissing) onUnavailable();
  }, [isMissing, onUnavailable]);

  if (state === 'off') {
    return (
      <Detour
        headline="NFC is off"
        text={`Until it’s on, your phone can’t read the tag for ${name}.`}
        onSums={onSums}
        link={{ title: 'Turn on NFC', onPress: turnOnNfc }}
      />
    );
  }

  const advice = () => {
    if (isFound) return 'That’s the one.';
    if (isLocked) return LOCKED_ADVICE;
    if (isWrong) return `That’s a different tag. Look for ${name}.`;
    return 'Then hold the back of your phone to it.';
  };
  return (
    <TagPage name={name} isFound={isFound} advice={advice()} onMissing={onMissing}>
      {isLocked && <BigButton title="Unlock the phone" onPress={unlockToRead} />}
    </TagPage>
  );
}
