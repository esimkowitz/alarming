export type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
};

export declare function Switch(props: SwitchProps): React.ReactElement;
