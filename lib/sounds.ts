/**
 * Sound assets and metadata for alarm sounds.
 *
 * The SOUNDS and SOUND_ASSETS are auto-generated from assets/sounds/sounds.yaml.
 * Run `task generate:sounds` to regenerate after modifying the YAML file.
 */

import { SOUNDS, SOUND_ASSETS, type SoundOption } from './sounds.generated';

export { SOUNDS, SOUND_ASSETS, type SoundOption };

export function getSoundLabel(soundId: string): string {
  return SOUNDS.find((s) => s.value === soundId)?.label ?? soundId;
}
