import { Platform } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from './useColorScheme';

/** For stacks whose screens show their own headlines, and only need buttons at the top. */
export function useHeaderOptions() {
  const colors = Colors[useColorScheme()];

  return {
    headerTitle: '',
    headerBackButtonDisplayMode: 'minimal' as const,
    headerTintColor: colors.text,
    headerShadowVisible: false,
    ...(Platform.OS === 'ios'
      ? { headerTransparent: true }
      : { headerStyle: { backgroundColor: colors.background } }),
  };
}
