import type { StyleProp, ViewStyle } from 'react-native';

export interface FABProps {
  icon: string;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
  accessibilityLabel?: string;
}

// Platform-specific implementations in FAB.ios.tsx and FAB.android.tsx
export declare function FAB(props: FABProps): React.ReactElement | null;
