import { useEventListener } from 'expo';
import { getSoundUri } from 'expo-alarm';
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioPlayer,
} from 'expo-audio';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { memo, useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { SoundShape } from '@/components/SoundShape';
import { useColorScheme } from '@/components/useColorScheme';
import { VolumeRow } from '@/components/VolumeRow';
import Colors, { Brand } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { SOUNDS, type SoundOption } from '@/lib/sounds';
import { useSoundChoiceStore } from '@/lib/stores/soundChoice';
import { DEFAULT_SETTINGS } from '@/lib/types';
import { count } from '@/lib/utils/time';

/** Choosing a sound plays it. The editor picks up the choice when this screen closes. */
export default function SoundScreen() {
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();

  const { choice, choose } = useSoundChoiceStore();
  const soundId = choice?.soundId ?? DEFAULT_SETTINGS.defaultSoundId;
  const volume = choice?.volume ?? DEFAULT_SETTINGS.defaultVolume;
  const chosen = Math.max(
    0,
    SOUNDS.findIndex((sound) => sound.value === soundId)
  );
  const [firstChosen] = useState(chosen);
  const sound = SOUNDS[chosen];

  const { isPlaying, play, stop } = usePreview(volume);

  const pick = useCallback(
    (id: string) => {
      choose({ soundId: id });
      play(id);
    },
    [choose, play]
  );

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo
  const isWide = window.width > window.height;
  const width = (window.width - insets.right) / (isWide ? 2 : 1);
  const paddingTop =
    Platform.OS === 'ios' ? (insets.right > 0 ? belowTopEdge(insets.top) : headerHeight) : 0;
  const rowHeight = Math.round(60 * Math.min(window.fontScale, 1.6));

  return (
    <View style={[styles.screen, isWide && styles.wide, { backgroundColor: colors.background }]}>
      <View style={[styles.chosen, { width, paddingTop }]}>
        <Text
          accessibilityRole="header"
          style={[styles.name, { color: colors.text }]}
          maxFontSizeMultiplier={1.2}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {sound.label}
        </Text>
        <Text style={[styles.length, { color: colors.text }]}>
          Lasts {count(sound.seconds, 'second')}, then repeats
        </Text>
        <View style={styles.player}>
          <Pressable
            style={({ pressed }) => [styles.play, pressed && styles.pressed]}
            onPress={() => (isPlaying ? stop() : play(soundId))}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Stop' : 'Play'}
          >
            <Svg width={26} height={26} viewBox="0 0 26 26">
              <Path
                d={isPlaying ? 'M5 5h16v16H5z' : 'M8 3l15 10L8 23z'}
                fill="#fff"
                stroke="#fff"
                strokeWidth={2}
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
          <SoundShape shape={sound.shape} width={width - 130} height={64} color={colors.text} />
        </View>
        <VolumeRow volume={volume} onChange={(value) => choose({ volume: value })} />
      </View>
      <FlatList
        style={styles.list}
        data={SOUNDS}
        keyExtractor={(item) => item.value}
        renderItem={({ item }) => (
          <SoundRow
            sound={item}
            isChosen={item.value === soundId}
            height={rowHeight}
            rightInset={insets.right}
            onPress={pick}
          />
        )}
        getItemLayout={(_, index) => ({ length: rowHeight, offset: rowHeight * index, index })}
        // Two rows above it show that there is more
        initialScrollIndex={Math.max(0, firstChosen - 2)}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + 12 }}
      />
    </View>
  );
}

const setVolume = (player: AudioPlayer, volume: number) => {
  player.volume = volume;
};

function usePreview(volume: number) {
  const [source, setSource] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const player = useAudioPlayer(source);
  const { isLoaded } = useAudioPlayerStatus(player);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(console.error);
  }, []);

  useEffect(() => {
    setVolume(player, volume);
  }, [player, volume]);

  useEffect(() => {
    if (source && isLoaded && isPlaying) player.play();
  }, [source, isLoaded, isPlaying, player]);

  useEventListener(player, 'playbackStatusUpdate', ({ didJustFinish }) => {
    if (didJustFinish) setIsPlaying(false);
  });

  const play = useCallback(
    (soundId: string) => {
      const uri = getSoundUri(soundId);
      if (!uri) return;
      // A new sound starts by itself once it has loaded
      if (uri === source) {
        player.seekTo(0);
        player.play();
      }
      setSource(uri);
      setIsPlaying(true);
    },
    [player, source]
  );

  const stop = () => {
    player.pause();
    setIsPlaying(false);
  };

  return { isPlaying, play, stop };
}

interface SoundRowProps {
  sound: SoundOption;
  isChosen: boolean;
  height: number;
  /** Its colour runs to the edge of the screen, and its content does not */
  rightInset: number;
  onPress: (soundId: string) => void;
}

const SoundRow = memo(function SoundRow({
  sound,
  isChosen,
  height,
  rightInset,
  onPress,
}: SoundRowProps) {
  const colors = Colors[useColorScheme()];
  const { background, text } = isChosen
    ? colors.chosen
    : { background: 'transparent', text: colors.text };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        { height, backgroundColor: background, paddingRight: rightInset + 24 },
        pressed && styles.pressed,
      ]}
      onPress={() => onPress(sound.value)}
      accessibilityRole="radio"
      accessibilityState={{ checked: isChosen }}
      accessibilityLabel={sound.label}
    >
      <Text
        style={[styles.rowName, isChosen && styles.rowNameChosen, { color: text }]}
        maxFontSizeMultiplier={1.6}
        numberOfLines={1}
      >
        {sound.label}
      </Text>
      <View style={!isChosen && styles.faint}>
        <SoundShape shape={sound.shape} width={130} height={34} color={text} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
  },
  chosen: {
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  name: {
    ...displayText(44),
  },
  length: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 4,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingTop: 16,
    paddingBottom: 10,
  },
  play: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.red,
  },
  pressed: {
    opacity: 0.6,
  },
  list: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingLeft: 24,
  },
  rowName: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 19,
  },
  rowNameChosen: {
    fontFamily: Fonts.bold,
  },
  faint: {
    opacity: 0.65,
  },
});
