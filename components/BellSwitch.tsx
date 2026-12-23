import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { Brand } from '@/constants/Colors';

const TIPPED_OVER = 38;

interface BellSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** One that is readable on the background: the clapper, and the whole outline while off */
  color: string;
  accessibilityLabel: string;
}

/** An on/off switch: the bell stands up when the alarm is on, and lies on its side when it is off. */
export function BellSwitch({ value, onValueChange, color, accessibilityLabel }: BellSwitchProps) {
  const reduceMotion = useReducedMotion();
  const angle = useSharedValue(value ? 0 : TIPPED_OVER);

  useEffect(() => {
    const target = value ? 0 : TIPPED_OVER;
    angle.set(reduceMotion ? target : withSpring(target, { damping: 9, stiffness: 180 }));
  }, [value, angle, reduceMotion]);

  const tilt = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));

  return (
    <Pressable
      style={styles.button}
      onPress={() => onValueChange(!value)}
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
            <Circle cx={28} cy={6} r={4} />
            {/* It has no gold behind it, so ink would disappear on a dark band */}
            <Path d="M22 43q6 6 12 0" fill="none" stroke={color} />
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
