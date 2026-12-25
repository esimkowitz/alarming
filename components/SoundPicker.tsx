import { useEventListener } from 'expo';
import { getSoundUri, stopTestAlarm } from 'expo-alarm';
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioPlayer,
} from 'expo-audio';
import { memo, useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import Animated, { FadeIn, FadeOut, useAnimatedReaction } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import Colors, { Brand } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowSideStatus } from '@/constants/Layout';
import { testAlarm } from '@/lib/scheduling';
import { SOUNDS, type SoundOption } from '@/lib/sounds';
import { deviceName } from '@/lib/utils/device';
import { count } from '@/lib/utils/time';
import { previewGain } from '@/lib/utils/volume';
import { CollapsingHeader, HeaderSpace, useHeaderScroll, useHeaderSizes } from './CollapsingHeader';
import { OutlineButton } from './OutlineButton';
import { SoundShape } from './SoundShape';
import { useClockAntics } from './useClockAntics';
import { useColorScheme } from './useColorScheme';
import { usePageLayout } from './usePageLayout';
import { VolumeRow } from './VolumeRow';

interface SoundPickerProps {
  soundId: string;
  volume: number;
  onChange: (changes: { soundId?: string; volume?: number }) => void;
}

const VOLUME_HINT = Platform.select({
  ios:
    `100% is your ${deviceName}’s alarm volume. ` +
    (parseInt(String(Platform.Version), 10) >= 27
      ? 'To set it apart from your ringtone, turn off Match Ringtone Volume in Settings > Sounds & Haptics > Alarms and Timers.'
      : 'It follows your ringtone volume.') +
    ' While an alarm rings, the volume buttons snooze it, if snooze is on.' +
    ' Playing a sound here uses the media volume. A test rings as loud as the alarm.',
  default: '100% is your phone’s alarm volume. Playing a sound here uses the media volume.',
});

/** The page to choose a sound on, which plays it. */
export function SoundPicker({ soundId, volume, onChange }: SoundPickerProps) {
  const colors = Colors[useColorScheme()];
  const { insets, window, isWide, width, paddingTop } = usePageLayout();

  const chosen = Math.max(
    0,
    SOUNDS.findIndex((sound) => sound.value === soundId)
  );
  const [firstChosen] = useState(chosen);
  const sound = SOUNDS[chosen];

  const { isPlaying, play, stop } = usePreview(volume);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    return () => void stopTestAlarm().catch(console.error);
  }, []);

  const test = () => {
    stop();
    void testAlarm(soundId, volume);
  };

  const pick = useCallback(
    (id: string) => {
      onChange({ soundId: id });
      play(id);
    },
    [onChange, play]
  );

  const rowHeight = Math.round(60 * Math.min(window.fontScale, 1.6));

  // How far the page scrolls before the play button leaves it
  const [playerTop, setPlayerTop] = useState(Infinity);
  const [isScrolled, setIsScrolled] = useState(false);
  const headerHeight = useHeaderHeight();
  const sizes = useHeaderSizes({ headerHeight, isBroad: true });
  const { scrollY, onScroll } = useHeaderScroll(isWide);
  const antics = useClockAntics(true);
  // The player is below the room for the header, and leaves below the small one
  const leavesAt = sizes.full + playerTop - sizes.compact;
  useAnimatedReaction(
    () => scrollY.get() > leavesAt,
    (now, before) => {
      if (now !== before) scheduleOnRN(setIsScrolled, now);
    }
  );

  const playButton = (size: number) => (
    <PlayButton
      size={size}
      isPlaying={isPlaying}
      onPress={() => (isPlaying ? stop() : play(soundId))}
    />
  );

  const top = (
    <View style={[styles.chosen, { width, paddingTop: isWide ? paddingTop : 0 }]}>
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
      <View
        style={styles.player}
        onLayout={({ nativeEvent }) => setPlayerTop(nativeEvent.layout.y)}
      >
        {playButton(64)}
        <SoundShape shape={sound.shape} width={width - 130} height={64} color={colors.text} />
      </View>
      <VolumeRow volume={volume} onChange={(value) => onChange({ volume: value })} />
      <Text style={[styles.volumeHint, { color: colors.text }]}>{VOLUME_HINT}</Text>
      {Platform.OS === 'ios' && <OutlineButton title="Test alarm" onPress={test} />}
    </View>
  );

  return (
    <View style={[styles.screen, isWide && styles.wide, { backgroundColor: colors.background }]}>
      {!isWide && (
        <CollapsingHeader
          sizes={sizes}
          scrollY={scrollY}
          antics={antics}
          title={['Sound']}
          accessory="headphones"
        />
      )}
      {isWide && (
        <ScrollView style={styles.half} contentInsetAdjustmentBehavior="never">
          {top}
        </ScrollView>
      )}
      <Animated.FlatList
        // It cannot change where it starts later
        key={String(isWide)}
        style={styles.list}
        ListHeaderComponent={
          isWide ? undefined : (
            <>
              <HeaderSpace sizes={sizes} onPoke={antics.poke} />
              {top}
            </>
          )
        }
        {...(!isWide && {
          onScroll,
          scrollEventThrottle: 16,
          snapToOffsets: [0, sizes.distance],
          snapToEnd: false,
        })}
        data={SOUNDS}
        keyExtractor={(item) => item.value}
        renderItem={({ item }: { item: SoundOption }) => (
          <SoundRow
            sound={item}
            isChosen={item.value === soundId}
            height={rowHeight}
            rightInset={insets.right}
            onPress={pick}
          />
        )}
        {...(isWide && {
          getItemLayout: (_: unknown, index: number) => ({
            length: rowHeight,
            offset: rowHeight * index,
            index,
          }),
          // Two rows above it show that there is more
          initialScrollIndex: Math.max(0, firstChosen - 2),
        })}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + 12 }}
      />
      {!isWide && (
        <>
          {insets.right > 0 && (
            <View
              style={[
                styles.sideCover,
                {
                  width: insets.right,
                  height: belowSideStatus(false),
                  backgroundColor: colors.background,
                },
              ]}
              pointerEvents="none"
            />
          )}
          {isScrolled && (
            <Animated.View
              style={[
                styles.bar,
                {
                  top: sizes.compact,
                  right: insets.right,
                  backgroundColor: colors.background,
                  borderBottomColor: colors.separator,
                },
              ]}
              entering={FadeIn.duration(150)}
              exiting={FadeOut.duration(150)}
            >
              {playButton(44)}
              <Text
                style={[styles.barName, { color: colors.text }]}
                maxFontSizeMultiplier={1.6}
                numberOfLines={1}
              >
                {sound.label}
              </Text>
            </Animated.View>
          )}
        </>
      )}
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
    setVolume(player, previewGain(volume));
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

interface PlayButtonProps {
  size: number;
  isPlaying: boolean;
  onPress: () => void;
}

function PlayButton({ size, isPlaying, onPress }: PlayButtonProps) {
  const iconSize = Math.round(size * 0.4);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.play,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={isPlaying ? 'Stop' : 'Play'}
    >
      <Svg width={iconSize} height={iconSize} viewBox="0 0 26 26">
        <Path
          d={isPlaying ? 'M5 5h16v16H5z' : 'M8 3l15 10L8 23z'}
          fill="#fff"
          stroke="#fff"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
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
  half: {
    flexGrow: 0,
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
  volumeHint: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginBottom: 14,
  },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingTop: 16,
    paddingBottom: 10,
  },
  play: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.red,
  },
  sideCover: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  bar: {
    position: 'absolute',
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 24,
    paddingBottom: 8,
    borderBottomWidth: 2,
  },
  barName: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 21,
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
