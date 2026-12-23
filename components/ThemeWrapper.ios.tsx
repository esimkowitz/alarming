import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useColorScheme } from '@/components/useColorScheme';
import type { ThemeWrapperProps } from './ThemeWrapper';

export function ThemeWrapper({ children }: ThemeWrapperProps) {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {children}
    </ThemeProvider>
  );
}
