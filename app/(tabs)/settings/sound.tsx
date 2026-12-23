import { useCallback } from 'react';

import { SoundPicker } from '@/components/SoundPicker';
import { useSettingsStore } from '@/lib/stores';
import { alarmDefaults, toSettings, type AlarmDefaults } from '@/lib/types';

/** The sound that new alarms start with */
export default function DefaultSoundScreen() {
  const { settings, updateSettings } = useSettingsStore();
  const { soundId, volume } = alarmDefaults(settings);
  const change = useCallback(
    (changes: Partial<AlarmDefaults>) => updateSettings(toSettings(changes)),
    [updateSettings]
  );

  return <SoundPicker soundId={soundId} volume={volume} onChange={change} />;
}
