import Svg, { Circle, Path } from 'react-native-svg';

import { Brand } from '@/constants/Colors';

/** A tag calling out. Decoration only. */
export function TagWaves({ width }: { width: number }) {
  return (
    <Svg
      width={width}
      height={(width * 250) / 230}
      viewBox="-115 -125 230 250"
      fill="none"
      stroke={Brand.red}
      strokeWidth={20}
      strokeLinecap="round"
    >
      <Circle cx={-90} r={16} fill={Brand.red} strokeWidth={0} />
      <Path d="M-50 -46Q-20 0 -50 46M0 -78Q50 0 0 78M52 -110Q122 0 52 110" />
    </Svg>
  );
}
