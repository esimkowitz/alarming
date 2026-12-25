import { startTrip, unlockPhone } from 'expo-alarm';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import NfcManager from 'react-native-nfc-manager';

import { BigButton } from '../BigButton';
import { useTagReader } from '../useTagReader';
import { Detour } from './Detour';
import { TagPage } from './TagPage';
import type { TappingProps } from './Tapping';

const unlock = () => void unlockPhone().catch(console.error);

/** The time runs on in the system's settings, so ask for a little more first. */
const turnOnNfc = () =>
  void startTrip()
    .then(() => NfcManager.goToNfcSetting())
    .catch(console.error);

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
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
  });

  const isLocked = state === 'locked';
  // By itself the first time, as there is no way around it
  useEffect(() => {
    if (isLocked) unlock();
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
    if (isLocked) return 'A locked phone can’t read tags, so unlock it first.';
    if (isWrong) return `That’s a different tag. Look for ${name}.`;
    return 'Then hold the back of your phone to it.';
  };
  return (
    <TagPage name={name} isFound={isFound} advice={advice()} onMissing={onMissing}>
      {isLocked && <BigButton title="Unlock the phone" onPress={unlock} />}
    </TagPage>
  );
}
