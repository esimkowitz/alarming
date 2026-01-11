// Platform-specific Icon component
// Import from this file - Metro resolves .ios.tsx or .android.tsx at build time

import type { ReactNode } from 'react';

export type IconName =
  | 'alarm'
  | 'calculate'
  | 'check'
  | 'chevronRight'
  | 'gridView'
  | 'nfc'
  | 'plus'
  | 'qrCode'
  | 'settings'
  | 'stop'
  | 'volumeMute'
  | 'volumeUp';

export interface IconProps {
  name: IconName;
  size: number;
  color: string;
}

// This file provides types only - actual implementation is in .ios.tsx and .android.tsx
export declare function Icon(props: IconProps): ReactNode;
