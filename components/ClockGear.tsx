import { useId } from 'react';
import Animated, { type SharedValue, useAnimatedProps } from 'react-native-reanimated';
import {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { EYE, type EyeAt, FACE_LINE } from '@/lib/clock/faces';
import { useColorScheme } from './useColorScheme';

/** What the clock wears on the other pages */
export type Accessory = 'shades' | 'hardHat' | 'magnifier' | 'headphones' | 'readingGlasses';

/** These cover his eyes, so he only shakes when tapped. With the others he also makes faces. */
export const coversEyes = (accessory: Accessory) =>
  accessory === 'shades' || accessory === 'magnifier' || accessory === 'readingGlasses';

/** Where the pupils are, from the middle of the eyes */
export interface Gaze {
  x: SharedValue<number>;
  y: SharedValue<number>;
}

const LINE = FACE_LINE;
const INK = '#2E1D26';
const TEAL = '#125461';

/** Teal that stands out from the page. It reaches past the clock, where dark teal would vanish. */
const GEAR = {
  light: { main: TEAL, shine: '#1E93A5', shade: '#0B3640', glint: '#A6E6E0', note: INK },
  dark: {
    main: '#4DB5C4',
    shine: '#A6E6E0',
    shade: '#2A7585',
    glint: '#A6E6E0',
    note: '#E3F6F3',
  },
};

// The parts that reach past the clock, which its shifted copies have too
const HANDLE = { d: 'M200 52L300 160', width: 46 };
const DOME = 'M-290-160C-290-600 290-600 290-160Z';
const BRIM = { x: -336, y: -200, width: 672, height: 72, rx: 36 };
const BAND = { d: 'M-318-80C-350-460 350-460 318-80', width: 56 };
const CUP = { x: -82, y: -150, width: 164, height: 300, rx: 82 };
const cupAt = (side: number) => `translate(${side * 338} -15)`;

const line = (d: string, width: number, color: string = LINE) => (
  <Path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
);

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface EyeProps extends EyeAt {
  /** Of the pupil */
  fill?: string;
  /** Moves the pupil from there */
  gaze?: Gaze;
}

export function Eye({ x, dx = 0, dy = EYE.dy, fill = LINE, gaze }: EyeProps) {
  const pupil = { x: x + dx, y: EYE.y + dy, fill };
  return (
    <>
      <Circle cx={x} cy={EYE.y} r={EYE.radius} fill="#fff" />
      {gaze ? (
        <LookingPupil {...pupil} gaze={gaze} />
      ) : (
        <Circle cx={pupil.x} cy={pupil.y} r={EYE.pupil} fill={fill} />
      )}
    </>
  );
}

function LookingPupil({ x, y, fill, gaze }: { x: number; y: number; fill: string; gaze: Gaze }) {
  const moved = useAnimatedProps(() => ({ cx: x + gaze.x.get(), cy: y + gaze.y.get() }));
  return <AnimatedCircle r={EYE.pupil} fill={fill} animatedProps={moved} />;
}

/** The face that goes with what he wears */
export function AccessoryFace({ accessory, gaze }: { accessory: Accessory; gaze?: Gaze }) {
  switch (accessory) {
    case 'shades':
      return (
        <>
          <Path
            d="M-200-96H-14Q-14 40-106 40Q-190 40-200-96ZM14-96H200Q190 40 106 40Q14 40 14-96Z"
            fill={INK}
          />
          {line('M-214-98H214', 26, INK)}
          {line('M-160-62L-124-70M54-62L90-70', 16, '#fff')}
          {line('M-90 112Q0 200 90 112', 26)}
        </>
      );
    case 'hardHat':
      return (
        <>
          <Eye x={-98} dy={8} gaze={gaze} />
          <Eye x={98} dy={8} gaze={gaze} />
          {line('M-62 128Q0 166 62 128', 24)}
        </>
      );
    case 'magnifier':
      return (
        <>
          <Eye x={-98} dy={-10} />
          <Circle cx={112} cy={-38} r={122} fill="#fff" stroke={TEAL} strokeWidth={30} />
          <Circle cx={112} cy={-38} r={62} fill={LINE} />
          <Circle cx={134} cy={-60} r={18} fill="#fff" />
          {line(HANDLE.d, HANDLE.width, TEAL)}
          {line('M-154-160Q-98-182-48-150', 24)}
          {line('M-40 138H40', 22)}
        </>
      );
    case 'headphones':
      return (
        <>
          {line('M-160-40Q-98-100-36-40M36-40Q98-100 160-40', 24)}
          {line('M-72 116Q0 190 72 116', 24)}
        </>
      );
    case 'readingGlasses':
      return <ReadingGlasses />;
  }
}

/** Half-moon glasses, and lids that hide whatever of his eyes is above the brows */
function ReadingGlasses() {
  const id = useId();
  return (
    <>
      <Defs>
        <ClipPath id={`${id}left`}>
          <Path d="M-200-70Q-98-110 2-70V100H-200Z" />
        </ClipPath>
        <ClipPath id={`${id}right`}>
          <Path d="M-2-70Q98-110 200-70V100H-2Z" />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id}left)`}>
        <Eye x={-98} dy={30} />
      </G>
      <G clipPath={`url(#${id}right)`}>
        <Eye x={98} dy={30} />
      </G>
      {line('M-182-70Q-98-110-14-70M14-70Q98-110 182-70', 24)}
      <Path
        d="M-188 10H-16Q-20 96-102 96Q-184 96-188 10ZM16 10H188Q184 96 102 96Q20 96 16 10Z"
        fill="rgba(255,255,255,0.35)"
        stroke={INK}
        strokeWidth={20}
      />
      {line('M-16 18Q0 4 16 18', 18)}
      {line('M-30 150H30', 22)}
    </>
  );
}

/** What goes over the face, whatever face he makes */
export function AccessoryGear({ accessory }: { accessory: Accessory }) {
  const gear = GEAR[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const id = useId();

  if (accessory === 'hardHat') {
    return (
      <>
        <Path d={DOME} fill={gear.main} />
        <Path d="M-52-488Q0-500 52-488V-160H-52Z" fill={gear.shine} />
        <Rect {...BRIM} fill={gear.main} />
        {line('M-216-278Q-190-396-102-438', 34, gear.glint)}
      </>
    );
  }
  if (accessory !== 'headphones') return null;

  const fill = `url(#${id})`;
  return (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor={gear.shine} />
          <Stop offset="0.45" stopColor={gear.main} />
          <Stop offset="1" stopColor={gear.shade} />
        </LinearGradient>
      </Defs>
      {line(BAND.d, BAND.width, fill)}
      {line(BAND.d, 12, 'rgba(255,255,255,0.35)')}
      {[-1, 1].map((side) => (
        <G key={side} transform={cupAt(side)}>
          <Rect {...CUP} fill={fill} />
          {line(`M${side * 40}-96Q${side * 62}-62 ${side * 58}-20`, 18, 'rgba(255,255,255,0.5)')}
        </G>
      ))}
      <G transform="translate(-8 -40)" fill={gear.note}>
        <Ellipse cx={352} cy={-330} rx={34} ry={26} />
        <Rect x={374} y={-448} width={14} height={118} />
        <Path d="M388-448q50 14 44 58q-10-30-44-30Z" />
      </G>
    </>
  );
}

/** What he wears in one color, for the shifted copies of him */
export function AccessorySilhouette({ accessory, color }: { accessory: Accessory; color: string }) {
  switch (accessory) {
    case 'hardHat':
      return (
        <>
          <Path d={DOME} />
          <Rect {...BRIM} />
        </>
      );
    case 'headphones':
      return (
        <>
          {line(BAND.d, BAND.width, color)}
          {[-1, 1].map((side) => (
            <Rect key={side} {...CUP} transform={cupAt(side)} />
          ))}
        </>
      );
    case 'magnifier':
      return line(HANDLE.d, HANDLE.width, color);
    // Glasses stay inside the clock
    case 'shades':
    case 'readingGlasses':
      return null;
  }
}
