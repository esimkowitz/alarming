import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * The room to keep free at the top of a screen without a header. An iPad app in a window has the
 * window controls in its top left corner, outside the regular safe area.
 */
export function useTopInset() {
  const { top } = useSafeAreaInsets();
  const clearOfControls = useSafeAreaInsets({ cornerAdaptation: 'vertical' }).top;
  return Platform.OS === 'ios' && Platform.isPad ? clearOfControls : top;
}

/** How far the window controls push what is at the left of a header, such as the back button. */
export function useWindowControlsWidth() {
  const { left } = useSafeAreaInsets();
  const clearOfControls = useSafeAreaInsets({ cornerAdaptation: 'horizontal' }).left;
  return Platform.OS === 'ios' && Platform.isPad ? clearOfControls - left : 0;
}
