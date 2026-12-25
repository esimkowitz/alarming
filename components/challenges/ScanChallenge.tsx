import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, Scanner } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { codesOf, nameOf } from '@/lib/challenges/scan';
import { useTargetsStore } from '@/lib/stores/targets';
import { deviceName } from '@/lib/utils/device';
import { useFrameColors } from '../ChallengeFrame';
import { LightButton, ScanCamera } from '../ScanCamera';
import { useCameraAccess } from '../useCameraAccess';
import { Detour } from './Detour';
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
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);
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

  const space = window.width - insets.right - 48;
  const width = isWide ? (space - 24) / 2 : space;
  const size = Math.min(342, width, window.height * (isWide ? 0.7 : 0.38));

  const words = (
    <Text accessibilityRole="header" style={styles.headline} maxFontSizeMultiplier={1.2}>
      {isFound ? 'Found it!' : 'Go and find'}
      {'\n'}
      <Text style={styles.name}>{name}</Text>
    </Text>
  );
  const camera = (
    <ScanCamera size={size} isOn={isAllowed} isLit={isLit && !isFound} onScan={onScan} />
  );
  const advice = (
    <Text style={[styles.hint, isWide && styles.hintBeside]} maxFontSizeMultiplier={1.6}>
      {wrong ? notThisOne : hint}
    </Text>
  );
  const actions = (
    <View style={styles.actions}>
      <LightButton isLit={isLit} onChange={setIsLit} />
      <Pressable
        style={({ pressed }) => [styles.missing, pressed && styles.pressed]}
        onPress={onMissing}
        disabled={isFound}
        accessibilityRole="button"
      >
        <Text style={styles.missingText} maxFontSizeMultiplier={1.4}>
          Code missing?
        </Text>
      </Pressable>
    </View>
  );

  return (
    <>
      {isWide ? (
        <View style={styles.wide}>
          <View style={[styles.center, { width }]}>{camera}</View>
          <View style={{ width }}>
            <View style={[styles.fill, styles.center]}>
              {words}
              {advice}
            </View>
            {actions}
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.stacked} alwaysBounceVertical={false}>
          {words}
          {camera}
          {advice}
          <View style={styles.fill} />
          {actions}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
  },
  stacked: {
    flexGrow: 1,
  },
  wide: {
    flex: 1,
    flexDirection: 'row',
    gap: 24,
  },
  headline: {
    ...displayText(44),
    color: Scanner.text,
    marginTop: 12,
    marginBottom: 20,
  },
  name: {
    color: Brand.gold,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    // As high as two lines, so that the buttons stay where they are
    minHeight: 46,
    color: Scanner.text,
    textAlign: 'center',
    marginVertical: 16,
    marginHorizontal: 12,
  },
  hintBeside: {
    textAlign: 'left',
    marginVertical: 0,
    marginHorizontal: 0,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  missing: {
    minHeight: 56,
    justifyContent: 'center',
  },
  missingText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Scanner.text,
  },
  pressed: {
    opacity: 0.6,
  },
});
