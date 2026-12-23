import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import Colors, { Brand } from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface RepeatDaysPickerProps {
  selectedDays: number[];
  onDaysChange: (days: number[]) => void;
}

const DAYS = [
  { index: 1, label: 'Monday' },
  { index: 2, label: 'Tuesday' },
  { index: 3, label: 'Wednesday' },
  { index: 4, label: 'Thursday' },
  { index: 5, label: 'Friday' },
  { index: 6, label: 'Saturday' },
  { index: 0, label: 'Sunday' },
];

const SHORT = 12;
const TALL = 30;

/** The days an alarm repeats: a tall red mark for each, a short grey one for the others. */
export function RepeatDaysPicker({ selectedDays, onDaysChange }: RepeatDaysPickerProps) {
  const colors = Colors[useColorScheme()];

  const toggleDay = (day: number) =>
    onDaysChange(
      selectedDays.includes(day)
        ? selectedDays.filter((selected) => selected !== day)
        : [...selectedDays, day].sort((a, b) => a - b)
    );

  return (
    <View style={styles.days}>
      {DAYS.map(({ index, label }) => {
        const isSelected = selectedDays.includes(index);
        return (
          <Pressable
            key={index}
            style={({ pressed }) => [styles.day, pressed && styles.pressed]}
            onPress={() => toggleDay(index)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={label}
          >
            <Mark isSelected={isSelected} />
            <Text style={[styles.letter, { color: colors.text }]} maxFontSizeMultiplier={1.6}>
              {label[0]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Grows when its day is chosen and shrinks back when it is not. Calmer than the bell: there are seven. */
function Mark({ isSelected }: { isSelected: boolean }) {
  const { unfilled } = Colors[useColorScheme()];
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    const target = isSelected ? 1 : 0;
    progress.set(reduceMotion ? target : withSpring(target, { damping: 26, stiffness: 260 }));
  }, [isSelected, progress, reduceMotion]);

  const mark = useAnimatedStyle(() => ({
    height: interpolate(progress.get(), [0, 1], [SHORT, TALL]),
    backgroundColor: interpolateColor(progress.get(), [0, 1], [unfilled, Brand.red]),
  }));

  return (
    <View style={styles.markSpace}>
      <Animated.View style={[styles.mark, mark]} />
    </View>
  );
}

const styles = StyleSheet.create({
  days: {
    flexDirection: 'row',
  },
  day: {
    flex: 1,
    minHeight: 62,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 7,
  },
  pressed: {
    opacity: 0.6,
  },
  markSpace: {
    width: 10,
    height: TALL,
  },
  // Outside the layout, so that the spring never pushes anything
  mark: {
    position: 'absolute',
    bottom: 0,
    width: 10,
    borderRadius: 5,
  },
  letter: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
});
