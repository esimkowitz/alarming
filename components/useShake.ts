import {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/** A shake of the head at something wrong: a style for what shakes, and the function that shakes it */
export function useShake(offsets: readonly number[]) {
  const shift = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));
  const shake = () =>
    shift.set(withSequence(...offsets.map((to) => withTiming(to, { duration: 60 }))));
  return { shakeStyle, shake };
}
