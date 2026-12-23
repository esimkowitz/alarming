import Svg, { Path } from 'react-native-svg';

import type { ScanTargetType } from '@/lib/types';
import { ChallengeIcon } from './ChallengeIcon';

interface CodeIconProps {
  type: ScanTargetType;
  size: number;
  color: string;
}

export function CodeIcon({ type, size, color }: CodeIconProps) {
  if (type !== 'barcode') return <ChallengeIcon type={type} size={size} color={color} />;

  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Path
        d="M4 6v16M9 6v16M13 6v16M19 6v16M24 6v16"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}
