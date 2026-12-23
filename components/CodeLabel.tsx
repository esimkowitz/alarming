import type { Ref } from 'react';
import Svg, { G, Path, Rect, Text } from 'react-native-svg';

import { Fonts } from '@/constants/Fonts';
import { qrPattern } from '@/lib/codes/printed';
import { ClockDrawing } from './ClockFace';

export const LABEL = { width: 262, height: 372 };

const INK = '#1A1014';
const CODE_SIZE = 190;
/** How wide a letter is, as a share of its size. The font's own widths can't be asked for. */
const LETTER = 0.58;

interface CodeLabelProps {
  name: string;
  value: string;
  height: number;
  /** For a picture of it */
  ref?: Ref<Svg>;
}

/** The paper label with a code, the same on screen, printed and as a picture. */
export function CodeLabel({ name, value, height, ref }: CodeLabelProps) {
  const { size, path } = qrPattern(value);
  const nameSize = Math.min(34, (LABEL.width - 28) / (name.length * LETTER));

  return (
    <Svg
      ref={ref}
      width={(height * LABEL.width) / LABEL.height}
      height={height}
      viewBox={`0 0 ${LABEL.width} ${LABEL.height}`}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Label for ${name}, with its code`}
    >
      <Rect width={LABEL.width} height={LABEL.height} fill="#FFFFFF" />
      <G transform={`translate(${LABEL.width / 2} 61) scale(${86 / 1024})`}>
        <ClockDrawing mood="awake" hour={7} minute={0} />
      </G>
      <Text
        x={LABEL.width / 2}
        y={136}
        fill={INK}
        fontFamily={Fonts.display}
        fontSize={nameSize}
        textAnchor="middle"
      >
        {name}
      </Text>
      <G transform={`translate(${(LABEL.width - CODE_SIZE) / 2} 158) scale(${CODE_SIZE / size})`}>
        <Path d={path} fill={INK} />
      </G>
    </Svg>
  );
}
