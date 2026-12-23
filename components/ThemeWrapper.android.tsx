import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { PaperProvider, MD3DarkTheme, MD3LightTheme } from 'react-native-paper';
import { useColorScheme } from '@/components/useColorScheme';
import type { ThemeWrapperProps } from './ThemeWrapper';

export function ThemeWrapper({ children }: ThemeWrapperProps) {
  const colorScheme = useColorScheme();
  const paperTheme = colorScheme === 'dark' ? MD3DarkTheme : MD3LightTheme;

  return (
    <PaperProvider theme={paperTheme}>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        {children}
      </ThemeProvider>
    </PaperProvider>
  );
}
