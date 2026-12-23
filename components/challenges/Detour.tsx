import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { isWideWindow } from '@/constants/Layout';
import { BigButton } from '../BigButton';
import { ClockFace } from '../ClockFace';
import { useColorScheme } from '../useColorScheme';
import { useNow } from '../useNow';

interface DetourProps {
  headline: string;
  text: string;
  onSums: () => void;
  /** Another way on, if there is one */
  link?: { title: string; onPress: () => void };
}

/** When a challenge cannot be done. There is always a way out, but a longer one. */
export function Detour({ headline, text, onSums, link }: DetourProps) {
  const { wake } = Colors[useColorScheme()];
  const now = useNow();
  const isWide = isWideWindow(useWindowDimensions());
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const size = Math.min(room.width, room.height);

  const words = (
    <View style={isWide ? styles.wideWords : styles.words}>
      <Text
        accessibilityRole="header"
        style={[styles.headline, { color: wake.text }]}
        maxFontSizeMultiplier={1.2}
      >
        {headline}
      </Text>
      <Text style={[styles.text, { color: wake.text }]} maxFontSizeMultiplier={1.6}>
        {text}
      </Text>
    </View>
  );
  const clock = (
    <View style={styles.clock} onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout)}>
      {/* Without much room, the words matter more */}
      {size > 100 && (
        <ClockFace mood="oneEyeOpen" hour={now.getHours()} minute={now.getMinutes()} size={size} />
      )}
    </View>
  );
  const actions = (
    <>
      <BigButton title="Solve five sums" onPress={onSums} />
      {link && (
        <Pressable
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          onPress={link.onPress}
          accessibilityRole="button"
        >
          <Text style={[styles.linkText, { color: wake.text }]} maxFontSizeMultiplier={1.6}>
            {link.title}
          </Text>
        </Pressable>
      )}
    </>
  );

  if (isWide) {
    return (
      <View style={styles.wide}>
        {clock}
        <View style={styles.half}>
          {words}
          {actions}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.stacked}>
      {words}
      {clock}
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  stacked: {
    flex: 1,
  },
  wide: {
    flex: 1,
    flexDirection: 'row',
    gap: 24,
  },
  half: {
    flex: 1,
  },
  words: {
    paddingTop: 16,
  },
  wideWords: {
    flex: 1,
    justifyContent: 'center',
  },
  headline: {
    ...displayText(44),
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    marginTop: 12,
  },
  clock: {
    flex: 1,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.6,
  },
});
