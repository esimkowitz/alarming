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
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { turnTo } from '@/lib/utils/turn';
import {
  type Accessory,
  AccessoryFace,
  AccessoryGear,
  AccessorySilhouette,
  coversEyes,
  type Gaze,
} from './ClockGear';

/** How much of its square stays empty at each side, as a share of the size */
export const CLOCK_EMPTY = { side: 0.145 };

export type Mood = 'awake' | 'asleep' | 'startled' | 'oneEyeOpen' | 'winking' | 'giggling';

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

const LINE = '#3F2831';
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
          <Ghost side={-1} accessory={accessory} />
          <Ghost side={1} accessory={accessory} />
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
          <G stroke="#D93A34" strokeLinecap="round">
            <Hand angle={minute * 6} length={150} strokeWidth={22} />
            <Hand angle={(hour % 12) * 30 + minute / 2} length={96} strokeWidth={28} />
          </G>
          <Circle r={21} fill="#D93A34" />
          <Circle r={8} fill="#FFE08A" />
        </>
      )}
      {accessory && <AccessoryGear accessory={accessory} />}
    </>
  );
}

const AnimatedLine = Animated.createAnimatedComponent(Line);

/** Turns to its new place, or moves there at once with Reduce Motion on. */
function Hand({
  angle,
  length,
  strokeWidth,
}: {
  angle: number;
  length: number;
  strokeWidth: number;
}) {
  const target = useRef(angle);
  const current = useSharedValue(angle);

  useEffect(() => {
    target.current = turnTo(target.current, angle);
    current.set(withTiming(target.current, { duration: 600, easing: Easing.inOut(Easing.cubic) }));
  }, [angle, current]);

  const tip = useAnimatedProps(() => {
    const radians = (current.get() * Math.PI) / 180;
    return { x2: Math.sin(radians) * length, y2: -Math.cos(radians) * length };
  });

  return <AnimatedLine x1={0} y1={0} strokeWidth={strokeWidth} animatedProps={tip} />;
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

/** One of the icon's two shifted copies: red to the left, teal to the right. */
function Ghost({ side, accessory }: { side: -1 | 1; accessory?: Accessory }) {
  const { color, opacity } =
    side < 0 ? { color: '#EE4438', opacity: 0.7 } : { color: '#1E93A5', opacity: 0.88 };

  return (
    <G transform={`translate(${82 * side} 4) rotate(${5 * side})`} opacity={opacity} fill={color}>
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

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function LookingPupil({ x, fill, gaze }: { x: number; fill: string; gaze: Gaze }) {
  const moved = useAnimatedProps(() => ({ cx: x + gaze.x.get(), cy: -52 + gaze.y.get() }));
  return <AnimatedCircle r={38} fill={fill} animatedProps={moved} />;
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
  const eye = (x: number, pupilX: number, pupilY: number) => (
    <>
      <Circle cx={x} cy={-38} r={84} fill="#fff" />
      <Circle cx={pupilX} cy={pupilY} r={38} fill={pupil} />
    </>
  );
  const line = (d: string, strokeWidth = 24) => (
    <Path d={d} fill="none" stroke={LINE} strokeWidth={strokeWidth} strokeLinecap="round" />
  );

  switch (mood) {
    case 'awake':
      return (
        <>
          {gaze ? (
            <>
              <Circle cx={-98} cy={-38} r={84} fill="#fff" />
              <Circle cx={98} cy={-38} r={84} fill="#fff" />
              <LookingPupil x={-98} fill={pupil} gaze={gaze} />
              <LookingPupil x={98} fill={pupil} gaze={gaze} />
            </>
          ) : (
            <>
              {eye(-98, -98, -52)}
              {eye(98, 98, -52)}
            </>
          )}
          {line('M-150-148Q-98-176-52-150M150-148Q98-176 52-150')}
          {line('M-70 118Q0 186 70 118', 22)}
        </>
      );
    case 'winking':
      return (
        <>
          {eye(-98, -98, -52)}
          {line('M38-28Q98-84 158-28')}
          {line('M-150-148Q-98-176-52-150M52-128Q104-140 150-118')}
          {line('M-80 112Q10 196 90 104', 22)}
        </>
      );
    case 'giggling':
      return (
        <>
          {line('M-158-28Q-98-84-38-28M38-28Q98-84 158-28')}
          {line('M-150-152Q-98-182-52-154M150-152Q98-182 52-154')}
          <Path d="M-86 108Q0 128 86 108Q70 206 0 208Q-70 206-86 108Z" fill={mouth} />
        </>
      );
    case 'asleep':
      return (
        <>
          {line('M-160-34Q-98 22-36-34M160-34Q98 22 36-34')}
          <Ellipse cy={140} rx={26} ry={20} fill={mouth} />
        </>
      );
    case 'startled':
      return (
        <>
          {eye(-98, -72, -32)}
          {eye(98, 72, -32)}
          {line('M-58-170Q-122-170-156-122M58-170Q122-170 156-122')}
          <Circle cy={146} r={60} fill={mouth} />
        </>
      );
    case 'oneEyeOpen':
      return (
        <>
          {eye(98, 84, -30)}
          {line('M-160-34Q-98 22-36-34M52-170Q112-176 150-128')}
          {line('M-44 146H44', 22)}
        </>
      );
  }
}
