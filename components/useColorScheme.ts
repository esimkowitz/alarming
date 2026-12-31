import { useColorScheme as useRNColorScheme } from 'react-native';

import type { ColorSchemeName } from '@/constants/Colors';

/** React Native's useColorScheme, but never null. */
export function useColorScheme(): ColorSchemeName {
  return useRNColorScheme() ?? 'light';
}
