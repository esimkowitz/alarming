import { Appearance, useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Wrapper around React Native's useColorScheme that never returns null.
 * Uses Appearance.getColorScheme() as fallback for the initial render
 * before the hook has subscribed to appearance changes.
 */
export function useColorScheme(): 'light' | 'dark' {
  const colorScheme = useRNColorScheme();
  return colorScheme ?? Appearance.getColorScheme() ?? 'light';
}
