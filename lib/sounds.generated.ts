// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from assets/sounds/sounds.yaml
// Run `task generate:sounds` to regenerate

import { AVPlaybackSource } from 'expo-av';

export interface SoundOption {
  value: string;
  label: string;
}

export const SOUNDS: SoundOption[] = [
  { value: 'alarm-clock-bell', label: 'Alarm Clock Bell' },
  { value: 'alarm-clock-beeps', label: 'Alarm Clock Beeps' },
  { value: 'alarm-clock-classic', label: 'Alarm Clock Classic' },
  { value: 'alarm-clock-electronic', label: 'Alarm Clock Electronic' },
  { value: 'alarm-clock-gentle', label: 'Alarm Clock Gentle' },
  { value: 'alarm-clock-loop', label: 'Alarm Clock Loop' },
  { value: 'alarm-clock-short', label: 'Alarm Clock Short' },
  { value: 'alarm-clock-sony', label: 'Alarm Clock Sony' },
  { value: 'alarm-clock-vintage', label: 'Alarm Clock Vintage' },
  { value: 'alarm-tone', label: 'Alarm Tone' },
  { value: 'bugle', label: 'Bugle Call' },
  { value: 'cause-for-alarm', label: 'Cause for Alarm' },
  { value: 'cheerful', label: 'Cheerful' },
  { value: 'good-morning', label: 'Good Morning' },
  { value: 'man-laughing', label: 'Man Laughing' },
  { value: 'quest', label: 'Quest' },
];

// Static asset map required for Metro bundler
// eslint-disable-next-line @typescript-eslint/no-require-imports
export const SOUND_ASSETS: Record<string, AVPlaybackSource> = {
  'alarm-clock-bell': require('@/assets/sounds/alarm-clock-bell.wav'),
  'alarm-clock-beeps': require('@/assets/sounds/alarm-clock-beeps.wav'),
  'alarm-clock-classic': require('@/assets/sounds/alarm-clock-classic.wav'),
  'alarm-clock-electronic': require('@/assets/sounds/alarm-clock-electronic.wav'),
  'alarm-clock-gentle': require('@/assets/sounds/alarm-clock-gentle.wav'),
  'alarm-clock-loop': require('@/assets/sounds/alarm-clock-loop.wav'),
  'alarm-clock-short': require('@/assets/sounds/alarm-clock-short.wav'),
  'alarm-clock-sony': require('@/assets/sounds/alarm-clock-sony.wav'),
  'alarm-clock-vintage': require('@/assets/sounds/alarm-clock-vintage.wav'),
  'alarm-tone': require('@/assets/sounds/alarm-tone.wav'),
  'bugle': require('@/assets/sounds/bugle.wav'),
  'cause-for-alarm': require('@/assets/sounds/cause-for-alarm.wav'),
  'cheerful': require('@/assets/sounds/cheerful.wav'),
  'good-morning': require('@/assets/sounds/good-morning.wav'),
  'man-laughing': require('@/assets/sounds/man-laughing.wav'),
  'quest': require('@/assets/sounds/quest.wav'),
};
