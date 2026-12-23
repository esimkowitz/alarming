import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

type Opens = 'menu' | 'screen' | 'website';

interface SettingRowProps {
  label: string;
  value?: string;
  /** What pressing it opens: a menu over the row, another screen, or the browser */
  opens?: Opens;
  onPress?: () => void;
  /** What pressing it does, for VoiceOver, if the label and value do not say */
  hint?: string;
  /** A control in place of the value */
  children?: ReactNode;
}

/** One setting on a line of its own. Rows are separated by lines, not cards. */
export function SettingRow({ label, value, opens, onPress, hint, children }: SettingRowProps) {
  const colors = Colors[useColorScheme()];

  const isLabelOnly = value === undefined && !children;
  const content = (
    <>
      <Text style={[styles.label, isLabelOnly && styles.shrink, { color: colors.text }]}>
        {label}
      </Text>
      {children ?? (
        <View style={styles.valueGroup}>
          {!isLabelOnly && <Text style={[styles.value, { color: colors.text }]}>{value}</Text>}
          {opens && <Arrow opens={opens} color={colors.text} />}
        </View>
      )}
    </>
  );
  const row = [styles.row, isLabelOnly && styles.oneLine, { borderTopColor: colors.separator }];
  // The menu around a row that opens one handles the press and names it
  if (!onPress) return <View style={row}>{content}</View>;

  return (
    <Pressable
      style={({ pressed }) => [row, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole={opens === 'website' ? 'link' : 'button'}
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
      accessibilityHint={hint}
    >
      {content}
    </Pressable>
  );
}

const ARROWS = {
  menu: [12, 18, 'M2 6l4-4 4 4M2 12l4 4 4-4'],
  screen: [9, 16, 'M1 1l6 7-6 7'],
  website: [13, 13, 'M3 2h8v8M11 2l-9 9'],
} as const;

/** Shows what pressing a row does. */
export function Arrow({ opens, color }: { opens: Opens; color: string }) {
  if (opens === 'menu' && Platform.OS === 'android') {
    return (
      <Svg width={14} height={14} viewBox="0 0 14 14">
        <Path d="M2 4h10l-5 6z" fill={color} />
      </Svg>
    );
  }
  const [width, height, path] = ARROWS[opens];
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
  /** Keeps the arrow beside a label of several lines */
  oneLine: {
    flexWrap: 'nowrap',
  },
  shrink: {
    flexShrink: 1,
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
