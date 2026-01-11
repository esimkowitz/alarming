/**
 * Alarm audio playback service.
 *
 * Handles playing alarm sounds with configuration that bypasses silent mode
 * on iOS and uses the alarm audio stream on Android.
 */

import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { SOUND_ASSETS } from '@/lib/sounds';

let currentPlayer: AudioPlayer | null = null;
let isConfigured = false;

/**
 * Configure the audio session for alarm playback.
 * Must be called before playing alarm sounds.
 *
 * - iOS: Enables playback in silent mode
 * - Both: Allows background playback
 */
export async function configureAlarmAudioSession(): Promise<void> {
  if (isConfigured) return;

  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  });

  isConfigured = true;
}

/**
 * Play an alarm sound.
 *
 * @param soundId - The sound ID from SOUND_ASSETS
 * @param volume - Volume level 0-1
 */
export async function playAlarmSound(soundId: string, volume: number): Promise<void> {
  // Ensure audio session is configured
  await configureAlarmAudioSession();

  // Stop any existing playback
  stopAlarmSound();

  const asset = SOUND_ASSETS[soundId];
  if (!asset) {
    console.warn(`Sound not found: ${soundId}`);
    return;
  }

  try {
    const player = createAudioPlayer(asset);
    player.loop = true;
    player.volume = volume;
    player.play();
    currentPlayer = player;
  } catch (error) {
    console.error('Failed to play alarm sound:', error);
  }
}

/**
 * Stop the currently playing alarm sound.
 */
export function stopAlarmSound(): void {
  if (currentPlayer) {
    try {
      currentPlayer.release();
    } catch (error) {
      console.warn('Error stopping sound:', error);
    }
    currentPlayer = null;
  }
}

/**
 * Set the volume of the currently playing sound.
 *
 * @param volume - Volume level 0-1
 */
export function setVolume(volume: number): void {
  if (currentPlayer) {
    currentPlayer.volume = volume;
  }
}

/**
 * Check if an alarm sound is currently playing.
 */
export function isPlaying(): boolean {
  return currentPlayer !== null;
}
