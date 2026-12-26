import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { Brand, Scanner } from '@/constants/Colors';
import { codesOf, nameOf } from '@/lib/challenges/scan';
import { useTargetsStore } from '@/lib/stores/targets';
import { deviceName } from '@/lib/utils/device';
import { useFrameColors } from '../ChallengeFrame';
import { LightButton, ScanCamera } from '../ScanCamera';
import { TextButton } from '../TextButton';
import { useCameraAccess } from '../useCameraAccess';
import { Detour } from './Detour';
import { FindPage } from './FindPage';
import type { ChallengeProps } from './types';

/** Get up, go to the code and scan it. Without the code or the camera, sums take its place. */
export function ScanChallenge({
  challenge,
  done,
  total,
  onStep,
  onMistake,
  onFallback,
}: ChallengeProps) {
  const codes = codesOf(
    challenge,
    useTargetsStore((state) => state.targets)
  );
  const camera = useCameraAccess();
  const [isMissing, setIsMissing] = useState(false);
  const name = nameOf(codes);

  if (codes.length === 0) {
    return (
      <Detour
        headline="There’s no code to scan"
        text="Solve five sums and we’ll call it a morning. You can choose a code later."
        onSums={() => onFallback('noCodeLeft')}
      />
    );
  }
  if (camera.isOff) {
    return (
      <Detour
        headline="The camera is off"
        text={`Alarming isn’t allowed to use it, so it can’t read the code for ${name}.`}
        onSums={() => onFallback('cameraOff')}
        link={{ title: camera.allowTitle, onPress: camera.allow }}
      />
    );
  }
  if (isMissing) {
    return (
      <Detour
        headline="Can’t find the code?"
        text="Solve five sums and we’ll call it a morning. You can print a new code later."
        onSums={() => onFallback('codeMissing')}
        link={{ title: 'Keep looking', onPress: () => setIsMissing(false) }}
      />
    );
  }
  return (
    <Scanning
      name={name}
      isFound={done === total}
      isAllowed={camera.isAllowed}
      isRight={(value) => codes.some((code) => code.value === value)}
      onFound={onStep}
      onWrong={onMistake}
      onMissing={() => setIsMissing(true)}
    />
  );
}

interface ScanningProps {
  name: string;
  isFound: boolean;
  isAllowed: boolean;
  isRight: (value: string) => boolean;
  onFound: () => void;
  onWrong: () => void;
  onMissing: () => void;
}

function Scanning({
  name,
  isFound,
  isAllowed,
  isRight,
  onFound,
  onWrong,
  onMissing,
}: ScanningProps) {
  const [isLit, setIsLit] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  useFrameColors(Scanner);

  const onScan = (value: string) => {
    if (isFound) return;
    if (isRight(value)) {
      setWrong(null);
      onFound();
    } else if (value !== wrong) {
      // Once for each code, as the camera goes on seeing it
      setWrong(value);
      onWrong();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
      AccessibilityInfo.announceForAccessibility(notThisOne);
    }
  };
  const notThisOne = `That’s a different code. Look for ${name}.`;
  const hint = isFound ? 'That’s the one.' : `Then point your ${deviceName} at its code.`;

  return (
    <FindPage
      task="Go and find"
      name={name}
      isFound={isFound}
      color={Scanner.text}
      nameColor={Brand.gold}
      picture={(size) => (
        <ScanCamera size={size} isOn={isAllowed} isLit={isLit && !isFound} onScan={onScan} />
      )}
      pictureShare={{ wide: 0.7, narrow: 0.38 }}
      advice={wrong ? notThisOne : hint}
    >
      <View style={styles.actions}>
        <LightButton isLit={isLit} onChange={setIsLit} />
        <TextButton
          title="Code missing?"
          color={Scanner.text}
          onPress={onMissing}
          isDisabled={isFound}
        />
      </View>
    </FindPage>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
