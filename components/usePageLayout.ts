import { useHeaderHeight } from 'expo-router/react-navigation';
import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { belowTopEdge, isWideWindow } from '@/constants/Layout';

/** The room on a screen with a header: below it, and beside the side column of an iPhone Duo. */
export function usePageLayout() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();

  const isWide = isWideWindow(window);
  const iosTop = insets.right > 0 ? belowTopEdge(insets.top) : headerHeight;

  return {
    insets,
    window,
    isWide,
    /** Of one half when side by side, or of the whole page */
    width: (window.width - insets.right) / (isWide ? 2 : 1),
    paddingTop: Platform.OS === 'ios' ? iosTop : 0,
  };
}
