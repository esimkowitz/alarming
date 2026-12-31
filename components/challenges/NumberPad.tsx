import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useColorScheme } from '../useColorScheme';

interface NumberPadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  onDone: () => void;
}

/**
 * A short tap for each key, like a keyboard's. On Android it is not sent to the vibrator, which would
 * stop the vibration of an alarm that rings meanwhile.
 */
const tap = () => {
  const felt =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Keyboard_Tap)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  felt.catch(console.error);
};

/** Our own, because the system's keyboard is small and covers half of the screen. */
export function NumberPad({ onDigit, onDelete, onDone }: NumberPadProps) {
  const { wake } = Colors[useColorScheme()];

  const digit = (value: string) => (
    <Key
      key={value}
      label={value}
      onPress={() => {
        tap();
        onDigit(value);
      }}
    >
      {value}
    </Key>
  );

  return (
    <View style={styles.pad}>
      {['123', '456', '789'].map((row) => (
        <View key={row} style={styles.row}>
          {[...row].map(digit)}
        </View>
      ))}
      <View style={styles.row}>
        <Key
          label="Delete"
          onPress={() => {
            tap();
            onDelete();
          }}
        >
          <Svg width={34} height={26} viewBox="0 0 34 26">
            <Path
              d="M11 3h19a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H11L2 13ZM16 9l8 8M24 9l-8 8"
              fill="none"
              stroke={wake.text}
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Key>
        {digit('0')}
        <Key label="Check answer" onPress={onDone}>
          OK
        </Key>
      </View>
    </View>
  );
}

function Key({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const { wake } = Colors[useColorScheme()];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.key,
        { backgroundColor: wake.key },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {typeof children === 'string' ? (
        <Text style={[styles.digit, { color: wake.text }]} maxFontSizeMultiplier={1.4}>
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pad: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  key: {
    flex: 1,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.5,
  },
  digit: {
    fontFamily: Fonts.bold,
    fontSize: 30,
  },
});
