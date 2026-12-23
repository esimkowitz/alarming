export interface HeaderButtonProps {
  title: 'Cancel' | 'Save' | 'Done' | 'Add';
  onPress: () => void;
  disabled?: boolean;
}

// Platform-specific implementations in HeaderButton.ios.tsx and HeaderButton.android.tsx
export declare function HeaderButton(props: HeaderButtonProps): React.ReactElement | null;
