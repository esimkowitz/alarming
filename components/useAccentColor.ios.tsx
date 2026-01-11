import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';

export function useAccentColor(): string {
  const colorScheme = useColorScheme() ?? 'light';
  return Colors[colorScheme].tint;
}
