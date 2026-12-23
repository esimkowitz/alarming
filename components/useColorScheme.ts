import { useColorScheme as useRNColorScheme } from 'react-native';

/** React Native's useColorScheme, but never null. */
export function useColorScheme(): 'light' | 'dark' {
  return useRNColorScheme() ?? 'light';
}
