import { MaterialIcons } from '@expo/vector-icons';
import type { IconName, IconProps } from './Icon';

// Map semantic icon names to Material icon names
const MATERIAL_ICON_MAP: Record<IconName, keyof typeof MaterialIcons.glyphMap> = {
  alarm: 'alarm',
  calculate: 'calculate',
  check: 'check',
  chevronRight: 'chevron-right',
  gridView: 'grid-view',
  nfc: 'nfc',
  plus: 'add',
  qrCode: 'qr-code',
  settings: 'settings',
  stop: 'stop',
  volumeMute: 'volume-mute',
  volumeUp: 'volume-up',
};

export function Icon({ name, size, color }: IconProps) {
  return <MaterialIcons name={MATERIAL_ICON_MAP[name]} size={size} color={color} />;
}
