import { useTheme } from 'react-native-paper';

export function useAccentColor(): string {
  const theme = useTheme();
  return theme.colors.primary;
}
