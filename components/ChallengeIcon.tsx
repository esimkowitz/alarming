import Svg, { Path, Rect } from 'react-native-svg';

import type { ChallengeType } from '@/lib/types';

interface ChallengeIconProps {
  type: ChallengeType;
  size: number;
  color: string;
}

export function ChallengeIcon({ type, size, color }: ChallengeIconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke={color}
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === 'math' && <Path d="M4 8h8M8 4v8M16 17h8M5 16l6 6M11 16l-6 6M17 8h7" />}
      {type === 'qr' && (
        <Path d="M4 10V4h6M18 4h6v6M24 18v6h-6M10 24H4v-6M10 10h3v3h-3zM16 16h2v2h-2z" />
      )}
      {type === 'nfc' && <Path d="M8 9q4 5 0 10M13 6q7 8 0 16M18 3q10 11 0 22" />}
      {type === 'typing' && <Path d="M4 8h20v13H4zM8 12h1M13 12h1M18 12h1M9 17h10" />}
      {type === 'maze' && <Path d="M4 4h20v20H4zM10 4v13h7M17 24v-13" />}
      {type === 'memory' && (
        <>
          <Rect x={4} y={4} width={8} height={8} rx={2} />
          <Rect x={16} y={4} width={8} height={8} rx={2} fill={color} />
          <Rect x={4} y={16} width={8} height={8} rx={2} fill={color} />
          <Rect x={16} y={16} width={8} height={8} rx={2} />
        </>
      )}
    </Svg>
  );
}
