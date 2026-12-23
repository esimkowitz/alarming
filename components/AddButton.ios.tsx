import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Brand } from '@/constants/Colors';
import type { AddButtonProps } from './AddButton';

const SIZE = 62;

/**
 * Floats above the tab bar. An iPhone Duo has its bars in a column on the right instead, so there it
 * is a toolbar button, which iOS puts in that column.
 */
export function AddButton({ onPress }: AddButtonProps) {
  const insets = useSafeAreaInsets();
  const hasSideColumn = insets.right > 0;

  return hasSideColumn ? (
    <>
      <Stack.Screen options={{ headerTransparent: true, headerTitle: '' }} />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          variant="prominent"
          tintColor={Brand.red}
          onPress={onPress}
          accessibilityLabel="Add an alarm"
        />
      </Stack.Toolbar>
    </>
  ) : (
    <FloatingButton onPress={onPress} bottom={insets.bottom + 12} />
  );
}

function FloatingButton({ onPress, bottom }: AddButtonProps & { bottom: number }) {
  const reduceTransparency = useReduceTransparency();

  const plus = (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Path d="M14 4v20M4 14h20" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" />
    </Svg>
  );

  return (
    <Pressable
      style={[styles.position, { bottom }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Add an alarm"
    >
      {isLiquidGlassAvailable() && !reduceTransparency ? (
        <GlassView
          style={styles.button}
          glassEffectStyle="regular"
          tintColor={Brand.red}
          isInteractive
        >
          {plus}
        </GlassView>
      ) : (
        <View style={[styles.button, styles.solid]}>{plus}</View>
      )}
    </Pressable>
  );
}

function useReduceTransparency(): boolean {
  const [isOn, setIsOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled().then(setIsOn).catch(console.error);
    const changed = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setIsOn);
    return () => changed.remove();
  }, []);
  return isOn;
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    right: 20,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solid: {
    backgroundColor: Brand.red,
  },
});
