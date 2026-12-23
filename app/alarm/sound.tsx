import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEventListener } from 'expo';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { getSoundUri } from 'expo-alarm';
import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAccentColor } from '@/components/useAccentColor';
import { useColorScheme } from '@/components/useColorScheme';
import { Icon } from '@/components/ui/Icon';
import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';
import { SOUNDS } from '@/lib/sounds';
import { useSoundSelectionStore } from '@/lib/stores/soundSelection';

export default function SoundSelectScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();
  const headerHeight = useHeaderHeight();
  const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

  const { selectedSoundId, setSelectedSoundId } = useSoundSelectionStore();
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const [currentSource, setCurrentSource] = useState<string | null>(null);

  const player = useAudioPlayer(currentSource);
  const status = useAudioPlayerStatus(player);
  const audioModeConfigured = useRef(false);

  // Configure audio mode on mount to play through silent mode
  useEffect(() => {
    if (!audioModeConfigured.current) {
      setAudioModeAsync({
        playsInSilentMode: true,
      }).catch(console.error);
      audioModeConfigured.current = true;
    }
  }, []);

  // Detect playback completion
  useEventListener(player, 'playbackStatusUpdate', ({ didJustFinish }) => {
    if (didJustFinish) {
      setPlayingSoundId(null);
    }
  });

  function playSound(soundId: string) {
    const uri = getSoundUri(soundId);
    if (!uri) return;

    if (currentSource === uri) {
      // Same sound - replay if loaded, otherwise useEffect will play when ready
      if (status.isLoaded) {
        player.seekTo(0);
        player.play();
      }
    } else {
      // Different sound - change source, useEffect will play when loaded
      setCurrentSource(uri);
    }
    setPlayingSoundId(soundId);
  }

  // Start playback when source is loaded
  useEffect(() => {
    if (currentSource && status.isLoaded && playingSoundId) {
      player.play();
    }
  }, [currentSource, status.isLoaded, playingSoundId, player]);

  function stopSound() {
    player.pause();
    setPlayingSoundId(null);
  }

  function handleSelectSound(soundId: string) {
    setSelectedSoundId(soundId);
    playSound(soundId);
  }

  // iOS 26 uses transparent background for Liquid Glass effect
  const backgroundColor = isIOS26 ? 'transparent' : colors.background;

  return (
    <>
      <Stack.Screen options={{ title: 'Alarm Sound' }} />
      <View style={[styles.container, { backgroundColor }]}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.contentContainer,
            Platform.OS === 'ios' && { paddingTop: headerHeight + 16 },
          ]}
        >
          <View style={[styles.listContainer, { backgroundColor: colors.card }]}>
            {SOUNDS.map((sound, index) => {
              const isSelected = selectedSoundId === sound.value;
              const isPlaying = playingSoundId === sound.value;

              return (
                <View key={sound.value}>
                  {index > 0 && (
                    <View style={[styles.divider, { backgroundColor: colors.separator }]} />
                  )}
                  <Pressable style={styles.row} onPress={() => handleSelectSound(sound.value)}>
                    <View style={styles.checkContainer}>
                      {isSelected && <Icon name="check" size={20} color={accentColor} />}
                    </View>
                    <Text style={[styles.label, { color: colors.text }]}>{sound.label}</Text>
                    <View style={styles.stopButtonContainer}>
                      {isPlaying && (
                        <Pressable
                          style={styles.stopButton}
                          onPress={(e) => {
                            e.stopPropagation();
                            stopSound();
                          }}
                          hitSlop={8}
                        >
                          <Icon name="stop" size={22} color={accentColor} />
                        </Pressable>
                      )}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  listContainer: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  checkContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  label: {
    flex: 1,
    fontSize: 17,
  },
  stopButtonContainer: {
    width: 36,
    height: 36,
    marginLeft: 8,
  },
  stopButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
