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
  /** Title shown at the top of the selection page */
  title?: string;
  /** Label shown on the left side of the row */
  label: string;
  /** Unique field name to identify this Select when returning from selection page */
  fieldName: string;
};

// Platform-specific implementations in Select.ios.tsx and Select.android.tsx
export declare function Select(props: SelectProps): React.ReactElement;
