import Svg, { Path } from 'react-native-svg';

import type { SpeakerIconProps } from './SpeakerIcon';

export function SpeakerIcon({ isOn, color }: SpeakerIconProps) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M3 9h4l5-5v16l-5-5H3z" fill={color} />
      <Path
        d={isOn ? 'M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13' : 'M3 3l18 18'}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
