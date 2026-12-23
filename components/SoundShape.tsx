import Svg, { Path } from 'react-native-svg';

interface SoundShapeProps {
  /** One digit per bar, 1 to 9 */
  shape: string;
  width: number;
  height: number;
  color: string;
}

const STEP = 5;
const HEIGHT = 34;

/** What a sound looks like, because a name like Krypton says nothing. Decoration only. */
export function SoundShape({ shape, width, height, color }: SoundShapeProps) {
  const bars = [...shape].map((digit, index) => {
    const reach = Number(digit) * 1.65;
    return `M${STEP / 2 + index * STEP} ${HEIGHT / 2 - reach}v${reach * 2}`;
  });

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${shape.length * STEP} ${HEIGHT}`}
      preserveAspectRatio="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={bars.join('')} stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}
