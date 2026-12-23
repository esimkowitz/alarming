export interface HeaderButtonProps {
  title: 'Cancel' | 'Save' | 'Done' | 'Add';
  onPress: () => void;
  disabled?: boolean;
}

export declare function HeaderButton(props: HeaderButtonProps): React.ReactElement | null;
