export interface DiscardDialogProps {
  visible: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}

// Platform-specific implementations in DiscardDialog.ios.tsx and DiscardDialog.android.tsx
export declare function DiscardDialog(props: DiscardDialogProps): React.ReactElement | null;
