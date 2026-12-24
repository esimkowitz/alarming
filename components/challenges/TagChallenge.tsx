import * as Haptics from 'expo-haptics';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import Colors, { Brand } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { codesOf, nameOf } from '@/lib/challenges/scan';
import { canReadTags, closeTagSheet, readTag } from '@/lib/codes/readTag';
import { useTargetsStore } from '@/lib/stores/targets';
import { BigButton } from '../BigButton';
import { useColorScheme } from '../useColorScheme';
import { Detour } from './Detour';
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
    />
  );
}

interface TappingProps {
  name: string;
  isFound: boolean;
  isRight: (value: string) => boolean;
  onFound: () => void;
  onWrong: () => void;
  onMissing: () => void;
  onUnavailable: () => void;
}

/** Apple's sheet covers the lower half of it. Once that is closed, the buttons are there. */
function Tapping({
  name,
  isFound,
  isRight,
  onFound,
  onWrong,
  onMissing,
  onUnavailable,
}: TappingProps) {
  const { wake } = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isWide = isWideWindow(window);

  const isShown = useRef(true);
  const isOpen = useRef(false);
  const open = async () => {
    if (isOpen.current || isFound) return;
    isOpen.current = true;
    const result = await readTag({
      message: `Hold the top of your iPhone to the tag for ${name}.`,
      foundMessage: 'Found it!',
      check: (value) => {
        if (value && isRight(value)) return null;
        if (isShown.current) onWrong();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
        return `That’s a different tag. Look for ${name}.`;
      },
    });
    isOpen.current = false;
    // The alarm rang again meanwhile
    if (!isShown.current) return;
    if (result.status === 'found') onFound();
    else if (result.status === 'unavailable') onUnavailable();
  };

  // By itself the first time. iOS refuses while the app is still opening from the Lock Screen, and
  // closing the sheet makes the app active too, which must not open it again.
  const openFirst = useEffectEvent(() => void open());
  useEffect(() => {
    isShown.current = true;
    const becameActive = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      becameActive.remove();
      openFirst();
    });
    if (AppState.currentState === 'active') {
      becameActive.remove();
      openFirst();
    }
    return () => {
      isShown.current = false;
      becameActive.remove();
      if (isOpen.current) void closeTagSheet();
    };
  }, []);

  const space = window.width - insets.right - 48;
  const width = isWide ? (space - 24) / 2 : space;
  const pictureWidth = Math.min(342, width, window.height * (isWide ? 0.8 : 0.4));

  const words = (
    <Text
      accessibilityRole="header"
      style={[styles.headline, { color: wake.text }]}
      maxFontSizeMultiplier={1.2}
    >
      {isFound ? 'Found it!' : 'Go and tap'}
      {'\n'}
      {name}
    </Text>
  );
  const picture = (
    <View style={styles.picture}>
      <TagWaves width={pictureWidth} />
    </View>
  );
  const actions = (
    <View>
      <BigButton title="Scan the tag" onPress={open} />
      <Pressable
        style={({ pressed }) => [styles.missing, pressed && styles.pressed]}
        onPress={onMissing}
        disabled={isFound}
        accessibilityRole="button"
      >
        <Text style={[styles.missingText, { color: wake.text }]} maxFontSizeMultiplier={1.6}>
          Tag missing?
        </Text>
      </Pressable>
    </View>
  );

  if (isWide) {
    return (
      <View style={styles.wide}>
        <View style={[styles.center, { width }]}>{picture}</View>
        <View style={{ width }}>
          <View style={[styles.fill, styles.center]}>{words}</View>
          {actions}
        </View>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.stacked} alwaysBounceVertical={false}>
      {words}
      {picture}
      <View style={styles.fill} />
      {actions}
    </ScrollView>
  );
}

/** A tag calling out. Decoration only. */
function TagWaves({ width }: { width: number }) {
  return (
    <Svg
      width={width}
      height={(width * 250) / 230}
      viewBox="-115 -125 230 250"
      fill="none"
      stroke={Brand.red}
      strokeWidth={20}
      strokeLinecap="round"
    >
      <Circle cx={-90} r={16} fill={Brand.red} strokeWidth={0} />
      <Path d="M-50 -46Q-20 0 -50 46M0 -78Q50 0 0 78M52 -110Q122 0 52 110" />
    </Svg>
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
    marginTop: 12,
    marginBottom: 20,
  },
  picture: {
    alignItems: 'center',
  },
  missing: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
