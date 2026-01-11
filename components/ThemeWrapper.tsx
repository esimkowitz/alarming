import type { ReactNode } from 'react';

export interface ThemeWrapperProps {
  children: ReactNode;
}

// Platform-specific implementations in ThemeWrapper.ios.tsx and ThemeWrapper.android.tsx
export declare function ThemeWrapper(props: ThemeWrapperProps): React.ReactElement;
