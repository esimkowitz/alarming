import { MaterialIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';
import { SOUNDS, SOUND_ASSETS } from '@/lib/sounds';
import { useSoundSelectionStore } from '@/lib/stores/soundSelection';
import { useColorScheme } from '@/components/useColorScheme';
import { useAccentColor } from '@/components/useAccentColor';

export default function SoundSelectScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const accentColor = useAccentColor();
  const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

  const { selectedSoundId, setSelectedSoundId } = useSoundSelectionStore();
  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  // Cleanup on unmount (stops playback when navigating back)
  useEffect(() => {
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  async function playSound(soundId: string) {
    // Stop any existing playback
    if (soundRef.current) {
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }

    const asset = SOUND_ASSETS[soundId];
    if (!asset) return;

    try {
      const { sound } = await Audio.Sound.createAsync(asset);
      soundRef.current = sound;
      setPlayingSoundId(soundId);

      // Listen for playback completion
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setPlayingSoundId(null);
        }
      });

      await sound.playAsync();
    } catch (error) {
      console.error('Failed to play sound:', error);
      setPlayingSoundId(null);
    }
  }

  async function stopSound() {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      setPlayingSoundId(null);
    }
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
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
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
                    <View style={styles.radioContainer}>
                      <View
                        style={[
                          styles.radio,
                          { borderColor: isSelected ? accentColor : colors.secondaryText },
                          isSelected && { backgroundColor: accentColor },
                        ]}
                      >
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.label,
                        { color: colors.text },
                        isSelected && { fontWeight: '500' },
                      ]}
                    >
                      {sound.label}
                    </Text>
                    {isPlaying && (
                      <Pressable
                        style={styles.stopButton}
                        onPress={(e) => {
                          e.stopPropagation();
                          stopSound();
                        }}
                        hitSlop={8}
                      >
                        <MaterialIcons name="stop" size={22} color={accentColor} />
                      </Pressable>
                    )}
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
    marginLeft: 52, // Align with text after radio button
  },
  radioContainer: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  label: {
    flex: 1,
    fontSize: 17,
  },
  stopButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});
