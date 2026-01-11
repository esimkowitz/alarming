// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from assets/sounds/sounds.yaml
// Run `task generate:sounds` to regenerate

import { AudioSource } from 'expo-audio';

export interface SoundOption {
  value: string;
  label: string;
}

export const SOUNDS: SoundOption[] = [
  { value: 'bell', label: 'Bell' },
  { value: 'beeps', label: 'Beeps' },
  { value: 'classic', label: 'Classic' },
  { value: 'electronic', label: 'Electronic' },
  { value: 'gentle', label: 'Gentle' },
  { value: 'loop', label: 'Loop' },
  { value: 'short_beep', label: 'Short Beep' },
  { value: 'sony', label: 'Sony' },
  { value: 'vintage', label: 'Vintage' },
  { value: 'alarm_tone', label: 'Alarm Tone' },
  { value: 'bugle', label: 'Bugle' },
  { value: 'cause_for_alarm', label: 'Cause for Alarm' },
  { value: 'cheerful', label: 'Cheerful' },
  { value: 'good_morning', label: 'Good Morning' },
  { value: 'man_laughing', label: 'Man Laughing' },
  { value: 'quest', label: 'Quest' },
];

// Static asset map required for Metro bundler
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const SOUND_ASSETS: Record<string, AudioSource> = {
  'bell': require('@/assets/sounds/bell.wav'),
  'beeps': require('@/assets/sounds/beeps.wav'),
  'classic': require('@/assets/sounds/classic.wav'),
  'electronic': require('@/assets/sounds/electronic.wav'),
  'gentle': require('@/assets/sounds/gentle.wav'),
  'loop': require('@/assets/sounds/loop.wav'),
  'short_beep': require('@/assets/sounds/short_beep.wav'),
  'sony': require('@/assets/sounds/sony.wav'),
  'vintage': require('@/assets/sounds/vintage.wav'),
  'alarm_tone': require('@/assets/sounds/alarm_tone.wav'),
  'bugle': require('@/assets/sounds/bugle.wav'),
  'cause_for_alarm': require('@/assets/sounds/cause_for_alarm.wav'),
  'cheerful': require('@/assets/sounds/cheerful.wav'),
  'good_morning': require('@/assets/sounds/good_morning.wav'),
  'man_laughing': require('@/assets/sounds/man_laughing.wav'),
  'quest': require('@/assets/sounds/quest.wav'),
};
