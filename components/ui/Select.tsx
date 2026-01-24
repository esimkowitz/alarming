export type SelectOption = {
  label: string;
  value: string;
};

export type SelectProps = {
  /** The currently selected value */
  value: string;
  /** Callback when a new value is selected */
  onValueChange: (value: string) => void;
  /** Available options to choose from */
  options: SelectOption[];
  /** Title shown in iOS action sheet */
  title?: string;
  /** Label shown on the left side of the row */
  label: string;
  /** Fixed width for iOS native picker (workaround for @expo/ui Host layout bug) */
  pickerWidth?: number;
};

// Platform-specific implementations in Select.ios.tsx and Select.android.tsx
export declare function Select(props: SelectProps): React.ReactElement;
