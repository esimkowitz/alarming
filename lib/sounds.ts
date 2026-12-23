import { SOUNDS, type SoundOption } from './sounds.generated';

export { SOUNDS, type SoundOption };

export function getSoundLabel(soundId: string): string {
  return SOUNDS.find((s) => s.value === soundId)?.label ?? soundId;
}
