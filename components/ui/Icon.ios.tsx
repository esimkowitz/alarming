import { SFSymbol, SymbolView } from 'expo-symbols';
import type { IconName, IconProps } from './Icon';

// Map semantic icon names to SF Symbol names
const SF_SYMBOL_MAP: Record<IconName, SFSymbol> = {
  alarm: 'alarm.fill',
  calculate: 'number',
  check: 'checkmark',
  chevronRight: 'chevron.right',
  gridView: 'square.grid.2x2',
  nfc: 'wave.3.right',
  plus: 'plus',
  qrCode: 'qrcode',
  settings: 'gearshape.fill',
  stop: 'stop.fill',
  volumeMute: 'speaker.slash.fill',
  volumeUp: 'speaker.wave.3.fill',
};

export function Icon({ name, size, color }: IconProps) {
  return <SymbolView name={SF_SYMBOL_MAP[name]} size={size} tintColor={color} />;
}
