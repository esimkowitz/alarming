import Svg, { Path } from 'react-native-svg';

import { Brand } from '@/constants/Colors';
import type { Picture } from '@/lib/challenges/memory';

const PATHS: Record<Picture, string> = {
  sun: 'M20 13a7 7 0 1 0 .1 0M20 4v3M20 33v3M4 20h3M33 20h3M9 9l2 2M29 29l2 2M31 9l-2 2M9 31l2-2',
  moon: 'M27 7a14 14 0 1 0 6 19A12 12 0 0 1 27 7Z',
  cup: 'M8 13h20v12a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7ZM28 16h3a4 4 0 0 1 0 9h-3',
  sock: 'M14 5h12v16l-9 11a6 6 0 0 1-9-8l6-7ZM14 11h12',
  key: 'M13 20a6 6 0 1 0-.1 0M18 18l14 14M27 27l4-4',
  fish: 'M6 20q10-13 22 0q-12 13-22 0ZM28 20l7-7v14ZM13 18h.1',
  star: 'M20 5l4.6 9.6 10.4 1.4-7.6 7.3 1.9 10.5L20 28.7l-9.3 5.1 1.9-10.5L5 16l10.4-1.4Z',
  heart: 'M20 33C9 25 5 20 5 14.5a7.5 7.5 0 0 1 15-1.5a7.5 7.5 0 0 1 15 1.5C35 20 31 25 20 33Z',
  house: 'M5 19L20 6l15 13M10 16v18h20V16M17 34v-9h6v9',
  tree: 'M20 5L10 18h5L7 29h26l-8-11h5ZM20 29v6',
  umbrella: 'M5 21a15 15 0 0 1 30 0ZM20 21v10a3.5 3.5 0 0 0 7 0M20 6V4',
  lightning: 'M23 4L9 23h9l-3 13 16-20h-9Z',
};

/** Always on a light card, so in ink. */
export function CardPicture({ picture }: { picture: Picture }) {
  return (
    <Svg width="60%" height="60%" viewBox="0 0 40 40">
      <Path
        d={PATHS[picture]}
        fill="none"
        stroke={Brand.ink}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
