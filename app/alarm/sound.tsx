import { SoundPicker } from '@/components/SoundPicker';
import { useSoundChoiceStore } from '@/lib/stores/soundChoice';
import { NEW_ALARM } from '@/lib/types';

/** The editor picks up the choice when this screen closes. */
export default function SoundScreen() {
  const { choice, choose } = useSoundChoiceStore();
  const { soundId, volume } = choice ?? NEW_ALARM;

  return <SoundPicker soundId={soundId} volume={volume} onChange={choose} />;
}
