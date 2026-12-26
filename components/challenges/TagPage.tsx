import type { ReactNode } from 'react';

import Colors from '@/constants/Colors';
import { TagWaves } from '../TagWaves';
import { TextButton } from '../TextButton';
import { useColorScheme } from '../useColorScheme';
import { FindPage } from './FindPage';

interface TagPageProps {
  /** Where the tag is */
  name: string;
  isFound: boolean;
  /** What to do there */
  advice?: string;
  /** The main button, if there is one */
  children?: ReactNode;
  onMissing: () => void;
}

/** What the tag challenge looks like, on both platforms. */
export function TagPage({ children, onMissing, ...page }: TagPageProps) {
  const { wake } = Colors[useColorScheme()];

  return (
    <FindPage
      {...page}
      task="Go and tap"
      color={wake.text}
      picture={(width) => <TagWaves width={width} />}
      pictureShare={{ wide: 0.8, narrow: 0.4 }}
      isLive
    >
      {children}
      <TextButton
        title="Tag missing?"
        color={wake.text}
        onPress={onMissing}
        isDisabled={page.isFound}
      />
    </FindPage>
  );
}
