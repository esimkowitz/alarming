import { Platform } from 'react-native';

/**
 * Where text can start at the top of a screen without a header. An iPhone Duo has its status icons at
 * the side, so its safe area at the top is small and text would sit in the curve of the corner.
 */
export const belowTopEdge = (topInset: number) => Math.max(topInset + 10, 30);

/**
 * Where a colored row that runs under the side column of an iPhone Duo can start. The status icons
 * above it are black in light mode, so they need the page behind them. The camera moves them down when
 * it is closed. There is no API for this: measured on the simulator.
 */
export const belowSideStatus = (isOpen: boolean) => (isOpen ? 112 : 160);

/**
 * Where text can start on a screen shown while an alarm rings. iOS draws its own alarm banner over
 * the top of the app, and it reaches just as far down on phones with a small safe area.
 */
export const belowAlarmBanner = (topInset: number) =>
  Platform.OS === 'ios' ? Math.max(topInset + 52, 114) : topInset + 32;
