import { memo, useEffect, useId, useRef } from 'react';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { FACE_LINE, FACES, GHOST_OPACITY, handAngles, HANDS, type Mood } from '@/lib/clock/faces';
import { turnTo } from '@/lib/utils/turn';
import {
  type Accessory,
  AccessoryFace,
  AccessoryGear,
  AccessorySilhouette,
  coversEyes,
  Eye,
  type Gaze,
} from './ClockGear';

/** How much of its square stays empty at each side, as a share of the size */
export const CLOCK_EMPTY = { side: 0.145 };

interface ClockFaceProps {
  mood: Mood;
  /** The time its hands show */
  hour: number;
  minute: number;
  size: number;
  /** Moves the pupils of an awake face */
  gaze?: Gaze;
  /** What he wears. With it, a `mood` other than awake is one he makes for a moment. */
  accessory?: Accessory;
}

const BELL =
  'M-138 0C-138-92-78-146 0-146C78-146 138-92 138 0Q138 26 112 26L-112 26Q-138 26-138 0Z';
const TICKS = Array.from({ length: 12 }, (_, index) => index);

/**
 * The clock from the app icon. Decoration only: it is hidden from VoiceOver, so
 * whatever it shows must also be in the text next to it.
 */
export const ClockFace = memo(function ClockFace({ size, ...drawing }: ClockFaceProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="-512 -514 1024 1024"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <ClockDrawing {...drawing} />
    </Svg>
  );
});

/** The clock on its own, to put into another drawing. It is 1024 wide, around its center. */
export function ClockDrawing({
  mood,
  hour,
  minute,
  gaze,
  accessory,
}: Omit<ClockFaceProps, 'size'>) {
  // Gradients are looked up by name across everything on screen
  const id = useId();
  const fill = (name: string) => `url(#${id}${name})`;
  const angles = handAngles(hour, minute);
  /** The face that goes with what he wears, unless he is making one that can be seen with it */
  const isThemed = accessory !== undefined && (mood === 'awake' || coversEyes(accessory));

  return (
    <>
      <Defs>
        <Shine id={`${id}rim`} cx="0.36" cy="0.22" r="0.92" colors="#FF7A5E #EE4438 #A81E3C" />
        <Shine id={`${id}bell`} cx="0.36" cy="0.2" r="0.95" colors="#FFE680 #FFBE33 #E57A1C" />
        <Shine id={`${id}dial`} cx="0.42" cy="0.26" r="0.82" colors="#FFE08A #FFC45C #F59B4B" />
        <Shine id={`${id}pupil`} cx="0.5" cy="0" r="1" colors="#5A4148 #44303A #2E1D26" />
        <Shine id={`${id}mouth`} cx="0.5" cy="0" r="1" colors="#5B1430 #87233E #B3324C" />
        <LinearGradient
          id={`${id}foot`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="270"
          x2="0"
          y2="400"
        >
          <Stop offset="0" stopColor="#A81E3C" />
          <Stop offset="0.55" stopColor="#EE4438" />
        </LinearGradient>
      </Defs>

      {mood === 'startled' && (
        <>
          <Ghost side={-1} color="#EE4438" accessory={accessory} />
          <Ghost side={1} color="#1E93A5" accessory={accessory} />
        </>
      )}

      <Path
        d="M-165 268L-218 352M165 268L218 352"
        stroke={fill('foot')}
        strokeWidth={96}
        strokeLinecap="round"
      />
      {[-39, 39].map((angle) => (
        <G key={angle} transform={`rotate(${angle}) translate(0 -352)`}>
          <Rect x={-17} y={-6} width={34} height={80} rx={10} fill="#B9853A" />
          <Circle cy={-150} r={27} fill={fill('bell')} />
          <Path d={BELL} fill={fill('bell')} />
          <Path
            d="M-96-52Q-78-102-28-118"
            fill="none"
            stroke="#fff"
            strokeWidth={20}
            strokeLinecap="round"
            opacity={0.55}
          />
        </G>
      ))}

      <Circle r={330} fill={fill('rim')} />
      <Path
        d="M-262-146A300 300 0 0 1-96-284"
        fill="none"
        stroke="#fff"
        strokeWidth={22}
        strokeLinecap="round"
        opacity={0.5}
      />
      <Circle r={268} fill={fill('dial')} />
      {TICKS.map((tick) => {
        const isQuarter = tick % 3 === 0;
        return (
          <Rect
            key={tick}
            x={-7}
            y={-250}
            width={14}
            height={isQuarter ? 34 : 22}
            rx={7}
            fill="#5A3438"
            opacity={isQuarter ? 0.95 : 0.55}
            transform={`rotate(${tick * 30})`}
          />
        );
      })}

      {isThemed ? (
        <AccessoryFace accessory={accessory} gaze={gaze} />
      ) : (
        <Expression mood={mood} pupil={fill('pupil')} mouth={fill('mouth')} gaze={gaze} />
      )}

      {/* No hands on glasses, as they would look to be in front of them */}
      {!(accessory && coversEyes(accessory)) && (
        <>
          <G stroke={HANDS.color} strokeLinecap="round">
            <Hand angle={angles.minute} {...HANDS.minute} />
            <Hand angle={angles.hour} {...HANDS.hour} />
          </G>
          {HANDS.cap.map(({ radius, color }) => (
            <Circle key={radius} r={radius} fill={color} />
          ))}
        </>
      )}
      {accessory && <AccessoryGear accessory={accessory} />}
    </>
  );
}

const AnimatedLine = Animated.createAnimatedComponent(Line);

/** Turns to its new place, or moves there at once with Reduce Motion on. */
function Hand({ angle, length, width }: { angle: number; length: number; width: number }) {
  const target = useRef(angle);
  const current = useSharedValue(angle);

  useEffect(() => {
    target.current = turnTo(target.current, angle);
    current.set(
      withTiming(target.current, { duration: HANDS.turnMs, easing: Easing.inOut(Easing.cubic) })
    );
  }, [angle, current]);

  const tip = useAnimatedProps(() => {
    const radians = (current.get() * Math.PI) / 180;
    return { x2: Math.sin(radians) * length, y2: -Math.cos(radians) * length };
  });

  return <AnimatedLine x1={0} y1={0} strokeWidth={width} animatedProps={tip} />;
}

function Shine({
  colors,
  ...gradient
}: {
  id: string;
  cx: string;
  cy: string;
  r: string;
  colors: string;
}) {
  return (
    <RadialGradient {...gradient}>
      {colors.split(' ').map((color, index) => (
        <Stop key={color} offset={index / 2} stopColor={color} />
      ))}
    </RadialGradient>
  );
}

/** One of the icon's two shifted copies: red to the left, teal to the right. Each shows through the other. */
function Ghost({ side, color, accessory }: { side: -1 | 1; color: string; accessory?: Accessory }) {
  return (
    <G
      transform={`translate(${82 * side} 4) rotate(${5 * side})`}
      opacity={GHOST_OPACITY}
      fill={color}
    >
      <Path
        d="M-165 268L-218 352M165 268L218 352"
        stroke={color}
        strokeWidth={96}
        strokeLinecap="round"
      />
      <Circle r={330} />
      {[-39, 39].map((angle) => (
        <G key={angle} transform={`rotate(${angle}) translate(0 -352)`}>
          <Circle cy={-150} r={27} />
          <Path d={BELL} />
        </G>
      ))}
      {accessory && <AccessorySilhouette accessory={accessory} color={color} />}
    </G>
  );
}

function Expression({
  mood,
  pupil,
  mouth,
  gaze,
}: {
  mood: Mood;
  pupil: string;
  mouth: string;
  gaze?: Gaze;
}) {
  const face = FACES[mood];
  return (
    <>
      {face.eyes.map((eye) => (
        <Eye key={eye.x} {...eye} fill={pupil} gaze={mood === 'awake' ? gaze : undefined} />
      ))}
      {face.lines.map(({ d, width }) => (
        <Path
          key={d}
          d={d}
          fill="none"
          stroke={FACE_LINE}
          strokeWidth={width}
          strokeLinecap="round"
        />
      ))}
      {face.mouth && <Path d={face.mouth} fill={mouth} />}
    </>
  );
}
