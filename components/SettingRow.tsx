import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface SettingRowProps {
  label: string;
  value?: string;
  /** What pressing it does: open a menu over the row, or another screen */
  opens?: 'menu' | 'screen';
  onPress?: () => void;
  /** A control in place of the value */
  children?: ReactNode;
}

/** One setting on a line of its own. Rows are separated by lines, not cards. */
export function SettingRow({ label, value, opens, onPress, children }: SettingRowProps) {
  const colors = Colors[useColorScheme()];

  const content = (
    <>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      {children ?? (
        <View style={styles.valueGroup}>
          <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
          {opens && <Arrow opens={opens} color={colors.text} />}
        </View>
      )}
    </>
  );
  const row = [styles.row, { borderTopColor: colors.separator }];
  // The menu around a row that opens one handles the press and names it
  if (!onPress) return <View style={row}>{content}</View>;

  return (
    <Pressable
      style={({ pressed }) => [row, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
    >
      {content}
    </Pressable>
  );
}

/** Shows what pressing a row does. */
export function Arrow({ opens, color }: { opens: 'menu' | 'screen'; color: string }) {
  if (opens === 'menu' && Platform.OS === 'android') {
    return (
      <Svg width={14} height={14} viewBox="0 0 14 14">
        <Path d="M2 4h10l-5 6z" fill={color} />
      </Svg>
    );
  }
  const [width, height, path] =
    opens === 'menu' ? [12, 18, 'M2 6l4-4 4 4M2 12l4 4 4-4'] : [9, 16, 'M1 1l6 7-6 7'];
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 50,
    flexDirection: 'row',
    // With large text, the value moves below a label that leaves it no room
    flexWrap: 'wrap',
    alignContent: 'center',
    alignItems: 'center',
    columnGap: 20,
    borderTopWidth: 2,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    maxWidth: '100%',
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
  valueGroup: {
    flexGrow: 1,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 9,
  },
  value: {
    flexShrink: 1,
    fontFamily: Fonts.bold,
    fontSize: 17,
    textAlign: 'right',
  },
});
