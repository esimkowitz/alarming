import type { DiscardDialogProps } from './DiscardDialog';

// iOS doesn't use this dialog - back confirmation is not part of iOS UX patterns
export function DiscardDialog(_props: DiscardDialogProps) {
  return null;
}
