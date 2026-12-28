import { Host, Image } from '@expo/ui/swift-ui';

import type { SpeakerIconProps } from './SpeakerIcon';

export function SpeakerIcon({ isOn, color }: SpeakerIconProps) {
  return (
    <Host matchContents>
      <Image
        systemName={isOn ? 'speaker.wave.2.fill' : 'speaker.slash.fill'}
        size={20}
        color={color}
      />
    </Host>
  );
}
