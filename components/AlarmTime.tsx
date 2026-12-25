import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { formatTime, splitTime } from '@/lib/utils/time';
import { CLOCK_EMPTY, ClockFace } from './ClockFace';
import { TimePicker } from './ui';
import { useClockAntics } from './useClockAntics';
import { useColorScheme } from './useColorScheme';

/** Apple's wheel is this wide and does not get narrower, so it is scaled to leave room for the clock */
const WHEEL = { width: 320, height: 216, scale: 0.82 };
/** The same as everything below it */
const PAGE_MARGIN = 24;
const GAP = 8;

interface AlarmTimeProps {
  hour: number;
  minute: number;
  onChange: (time: { hour: number; minute: number }) => void;
  /** The space it has */
  width: number;
}

/** The alarm's time beside the clock: a wheel on iPhone, and a large time that opens a dialog on Android. */
export function AlarmTime({ hour, minute, onChange, width }: AlarmTimeProps) {
  const { fontScale } = useWindowDimensions();
  const [date] = useState(() => new Date(new Date().setHours(hour, minute, 0, 0)));

  // The clock is decoration, so it makes way for the time and for large text
  const besideClock = Platform.OS === 'ios' ? WHEEL.width * WHEEL.scale : 190;
  const roomForClock = Math.min(
    (width - besideClock - PAGE_MARGIN - GAP) / (1 - 2 * CLOCK_EMPTY.side),
    200
  );
  const clockSize = fontScale > 1.35 || roomForClock < 80 ? 0 : roomForClock;
  const wheelScale = clockSize > 0 ? WHEEL.scale : 1;
  const { face, gazeX, gazeY, tilt, poke } = useClockAntics(true);
  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt.get()}deg` }] }));

  return (
    <View style={styles.time}>
      {clockSize > 0 && (
        <Pressable
          // Decoration only, so VoiceOver passes it by
          accessible={false}
          onPress={poke}
          style={{
            marginLeft: PAGE_MARGIN - clockSize * CLOCK_EMPTY.side,
            marginRight: GAP - clockSize * CLOCK_EMPTY.side,
          }}
        >
          <Animated.View style={shake}>
            <ClockFace
              mood={face ?? 'awake'}
              gaze={{ x: gazeX, y: gazeY }}
              hour={hour}
              minute={minute}
              size={clockSize}
            />
          </Animated.View>
        </Pressable>
      )}
      <View style={styles.control}>
        {Platform.OS === 'ios' ? (
          <View
            style={{
              width: WHEEL.width,
              marginHorizontal: (WHEEL.width * (wheelScale - 1)) / 2,
              marginVertical: (WHEEL.height * (wheelScale - 1)) / 2,
              transform: [{ scale: wheelScale }],
            }}
          >
            <TimePicker
              initialDate={date.toISOString()}
              onDateSelected={(time) =>
                onChange({ hour: time.getHours(), minute: time.getMinutes() })
              }
            />
          </View>
        ) : (
          <TimeButton hour={hour} minute={minute} onChange={onChange} />
        )}
      </View>
    </View>
  );
}

function TimeButton({ hour, minute, onChange }: Omit<AlarmTimeProps, 'width'>) {
  const colors = Colors[useColorScheme()];
  const [isOpen, setIsOpen] = useState(false);
  const { time, period } = splitTime(hour, minute);

  return (
    <>
      <Pressable
        style={({ pressed }) => pressed && styles.pressed}
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${formatTime(hour, minute)}. Change`}
      >
        <Text style={[styles.large, { color: colors.text }]} maxFontSizeMultiplier={1.2}>
          {time}
        </Text>
        <Text style={[styles.change, { color: colors.text }]}>
          {period ? `${period}, change` : 'Change'}
        </Text>
      </Pressable>
      {isOpen && (
        <TimePicker
          // oxlint-disable-next-line react/purity -- only the time of day is used
          initialDate={new Date(new Date().setHours(hour, minute, 0, 0)).toISOString()}
          onDateSelected={(selected) => {
            setIsOpen(false);
            onChange({ hour: selected.getHours(), minute: selected.getMinutes() });
          }}
          onDismiss={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  time: {
    minHeight: 190,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  control: {
    flex: 1,
    alignItems: Platform.OS === 'ios' ? 'center' : 'flex-start',
  },
  pressed: {
    opacity: 0.6,
  },
  large: {
    ...displayText(62),
  },
  change: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    textDecorationLine: 'underline',
  },
});
