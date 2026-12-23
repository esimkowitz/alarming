export interface AddButtonProps {
  onPress: () => void;
}

// Platform-specific implementations in AddButton.ios.tsx and AddButton.android.tsx
export declare function AddButton(props: AddButtonProps): React.ReactElement;
