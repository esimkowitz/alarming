/**
 * Sound assets and metadata for alarm sounds.
 *
 * SOUNDS is auto-generated from assets/sounds/sounds.yaml.
 * Run `task generate:sounds` to regenerate after modifying the YAML file.
 */

import { SOUNDS, type SoundOption } from './sounds.generated';

export { SOUNDS, type SoundOption };

export function getSoundLabel(soundId: string): string {
  return SOUNDS.find((s) => s.value === soundId)?.label ?? soundId;
}
