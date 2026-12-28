import {
  createElement,
  type ElementType,
  memo,
  type ReactElement,
  useEffect,
  useId,
  useRef,
} from 'react';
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

import { HANDS_TURN } from '@/lib/clock/antics';
import {
  body,
  cap,
  expression,
  GHOSTS,
  outline,
  paints,
  type Shape,
  VIEW_BOX,
} from '@/lib/clock/drawing';
import { FACES, handAngles, HANDS, type Mood } from '@/lib/clock/faces';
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
  /** Moves the pupils of a face that looks around */
  gaze?: Gaze;
  /** What he wears. With it, a `mood` other than awake is one he makes for a moment. */
  accessory?: Accessory;
}

/**
 * The clock from the app icon. Decoration only: it is hidden from VoiceOver, so
 * whatever it shows must also be in the text next to it.
 */
export const ClockFace = memo(function ClockFace({ size, ...drawing }: ClockFaceProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox={VIEW_BOX}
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
  const angles = handAngles(hour, minute);
  /** The face that goes with what he wears, unless he is making one that can be seen with it */
  const isThemed = accessory !== undefined && (mood === 'awake' || coversEyes(accessory));

  return (
    <>
      {draw([paints(id)])}
      {FACES[mood].isDouble &&
        GHOSTS.map((ghost) => (
          <G key={ghost.fill} {...ghost}>
            {draw(outline(ghost.fill))}
            {accessory && <AccessorySilhouette accessory={accessory} color={ghost.fill} />}
          </G>
        ))}
      {draw(body(id))}

      {isThemed ? (
        <AccessoryFace accessory={accessory} gaze={gaze} />
      ) : (
        <>
          {FACES[mood].eyes.map((eye) => (
            <Eye
              key={eye.x}
              {...eye}
              fill={`url(#${id}pupil)`}
              gaze={FACES[mood].looksAround ? gaze : undefined}
            />
          ))}
          {draw(expression(mood, id))}
        </>
      )}

      {/* No hands on glasses, as they would look to be in front of them */}
      {!(accessory && coversEyes(accessory)) && (
        <>
          <G stroke={HANDS.color} strokeLinecap="round">
            <Hand angle={angles.minute} {...HANDS.minute} />
            <Hand angle={angles.hour} {...HANDS.hour} />
          </G>
          {draw(cap)}
        </>
      )}
      {accessory && <AccessoryGear accessory={accessory} />}
    </>
  );
}

const TAGS = {
  circle: Circle,
  defs: Defs,
  g: G,
  linearGradient: LinearGradient,
  path: Path,
  radialGradient: RadialGradient,
  rect: Rect,
  stop: Stop,
};

/** Not a component, as a gradient only finds stops that are its own children */
export const draw = (shapes: Shape[]): ReactElement[] =>
  shapes.map(([tag, attributes, children], index) =>
    // Nothing in a drawing moves to another place in it, so its number will do as a key
    createElement(
      TAGS[tag] as ElementType,
      { key: index, ...attributes },
      children && draw(children)
    )
  );

const AnimatedLine = Animated.createAnimatedComponent(Line);

/** Turns to its new place, or moves there at once with Reduce Motion on. */
function Hand({ angle, length, width }: { angle: number; length: number; width: number }) {
  const target = useRef(angle);
  const current = useSharedValue(angle);

  useEffect(() => {
    target.current = turnTo(target.current, angle);
    current.set(
      withTiming(target.current, {
        duration: HANDS_TURN.ms,
        easing: Easing.bezier(...HANDS_TURN.pace),
      })
    );
  }, [angle, current]);

  const tip = useAnimatedProps(() => {
    const radians = (current.get() * Math.PI) / 180;
    return { x2: Math.sin(radians) * length, y2: -Math.cos(radians) * length };
  });

  return <AnimatedLine x1={0} y1={0} strokeWidth={width} animatedProps={tip} />;
}
