export type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

// Platform-specific implementations in Switch.ios.tsx and Switch.android.tsx
export declare function Switch(props: SwitchProps): React.ReactElement;
