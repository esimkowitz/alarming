import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import Colors, { Brand } from '@/constants/Colors';
import { isWatching } from '@/lib/scheduling/watching';
import { tap } from './tap';
import { useColorScheme } from './useColorScheme';

const TIPPED_OVER = 38;

interface BellSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Readable on the background, where it draws the outline of a bell that is off */
  color: string;
  accessibilityLabel: string;
}

/**
 * An on/off switch: the bell stands up when the alarm is on, and lies on its side when it is off. It
 * swings from one to the other only in front of the user, and is otherwise just there.
 */
export function BellSwitch({ value, onValueChange, color, accessibilityLabel }: BellSwitchProps) {
  const angle = useSharedValue(value ? 0 : TIPPED_OVER);
  const isDark = useColorScheme() === 'dark';
  // In light mode only the band with white text is dark
  const isDarkBand = isDark || color === Colors.light.bands.dawn.text;
  /** A press is always seen, also one that comes before the app has caught up */
  const wasPressed = useRef(false);

  useEffect(() => {
    const to = value ? 0 : TIPPED_OVER;
    const isSeen = wasPressed.current || isWatching();
    wasPressed.current = false;
    angle.set(isSeen ? withSpring(to, { damping: 9, stiffness: 180 }) : to);
  }, [value, angle]);

  const tilt = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));

  return (
    <Pressable
      style={styles.button}
      onPress={() => {
        tap();
        wasPressed.current = true;
        onValueChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={tilt}>
        <Svg width={56} height={52} viewBox="0 -2 56 52">
          <G
            fill={value ? Brand.gold : 'none'}
            stroke={value ? Brand.ink : color}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <Path d="M8 34C8 18 16 9 28 9s20 9 20 25q0 4-4 4H12q-4 0-4-4Z" />
            {/* Its edge only touches the dome, so that the dome's line does not cross its inside */}
            <Circle cx={28} cy={5} r={4} />
            {/* It has no gold behind it, so ink would disappear on a dark band */}
            <Path
              d="M22 43q6 6 12 0"
              fill="none"
              stroke={value && isDarkBand ? Brand.gold : color}
            />
          </G>
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
