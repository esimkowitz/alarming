import Svg, { Path } from 'react-native-svg';

import { Brand } from '@/constants/Colors';
import type { Picture } from '@/lib/challenges/memory';
import { PICTURE_PATHS } from '@/lib/challenges/pictures';

/** Always on a light card, so in ink. */
export function CardPicture({ picture }: { picture: Picture }) {
  return (
    <Svg width="60%" height="60%" viewBox="0 0 40 40">
      <Path
        d={PICTURE_PATHS[picture]}
        fill="none"
        stroke={Brand.ink}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
