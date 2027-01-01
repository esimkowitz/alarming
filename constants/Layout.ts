import { Platform } from 'react-native';

/** How far a page's content stays from the sides of the screen, or of its column. */
export const PAGE_MARGIN = 24;

/**
 * Whether two halves fit side by side: an open iPhone Duo, an unfolded Android phone, or a tablet on
 * its side. Some unfolded phones are a little taller than wide, and must not change when turned.
 */
export const isWideWindow = ({ width, height }: { width: number; height: number }) =>
  width > height || (width >= 600 && width >= height * 0.8);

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

/** Where colored rows can start: below those icons on an iPhone Duo, and at `otherwise` elsewhere. */
export const sideRowsTop = (insets: { right: number }, isOpen: boolean, otherwise = 0) =>
  insets.right > 0 ? belowSideStatus(isOpen) : otherwise;

/**
 * The middle of the button to save in the side column of an iPhone Duo, which is below the one to
 * cancel. Measured as well.
 */
export const sideSaveButton = (isOpen: boolean) => belowSideStatus(isOpen) + 97;

/**
 * Where text can start on a screen shown while an alarm rings. iOS draws its own alarm banner over
 * the top of the app, and it reaches just as far down on phones with a small safe area.
 */
export const belowAlarmBanner = (topInset: number) =>
  Platform.OS === 'ios' ? Math.max(topInset + 52, 114) : topInset + 32;
