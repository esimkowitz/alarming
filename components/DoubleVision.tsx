import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface DoubleVisionProps {
  children: string;
  size: number;
  /** How far apart the ghosts are. 0 is in focus. */
  blur: number;
  color: string;
  style?: StyleProp<TextStyle>;
  /** What VoiceOver says instead of the text */
  accessibilityLabel?: string;
}

/** Text seen double, like the clock in the app icon. The text itself is always sharp. */
export function DoubleVision({
  children,
  size,
  blur,
  color,
  style,
  accessibilityLabel,
}: DoubleVisionProps) {
  const { ghosts } = Colors[useColorScheme()].wake;
  const text = [displayText(size), style];

  return (
    <View accessible accessibilityRole="header" accessibilityLabel={accessibilityLabel ?? children}>
      {blur > 0 &&
        ghosts.map((ghost, index) => (
          <Text
            key={ghost}
            allowFontScaling={false}
            style={[
              text,
              StyleSheet.absoluteFill,
              {
                color: ghost,
                transform: [{ translateX: index === 0 ? -blur : blur }, { translateY: blur / 4 }],
              },
            ]}
          >
            {children}
          </Text>
        ))}
      <Text allowFontScaling={false} style={[text, { color }]}>
        {children}
      </Text>
    </View>
  );
}
