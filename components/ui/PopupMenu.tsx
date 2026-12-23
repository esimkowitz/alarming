import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export type MenuOption = {
  label: string;
  value: string;
};

export type MenuSection = {
  /** iOS only */
  title?: string;
  options: MenuOption[];
  /** The value with the check mark */
  selected?: string;
};

export type PopupMenuProps = {
  /** What screen readers say for what is pressed */
  label: string;
  value: string;
  sections: MenuSection[];
  onSelect: (value: string) => void;
  /** What is pressed. It must not handle presses itself. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// Platform-specific implementations in PopupMenu.ios.tsx and PopupMenu.android.tsx
export declare function PopupMenu(props: PopupMenuProps): React.ReactElement;
