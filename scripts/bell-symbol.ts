/**
 * The bell that switches an alarm on and off, as custom SF Symbols for the Control Center switch.
 * The shapes and coordinates are those of `components/BellSwitch.tsx`. A symbol has one color and
 * no lines, so a bell that is on is solid, and every line is a filled shape.
 */

import { SYMBOL_MIDDLE, symbolTemplate } from './symbol-template';

type Point = [number, number];
/** A point on a line, and which way the line goes there */
type Step = { at: Point; along: Point };

/** As in BellSwitch: how far a bell that is off lies on its side, and its line */
const TIPPED_OVER = 38;
const LINE = 3;
/** From the switch's units to the template's, for a bell as large as Apple's `bell.fill` */
const SCALE = 2.1;
/** Half the width of the drawing, and room beside it, the same for both bells */
const MARGIN = 56;

/** How many straight pieces a curve is drawn with, more than can be told apart at any size */
const PIECES = 32;
const steps = <T>(draw: (t: number) => T, from = 0) =>
  Array.from({ length: PIECES + 1 - from }, (_, i) => draw((i + from) / PIECES));

const unit = (x: number, y: number): Point => {
  const length = Math.hypot(x, y);
  return [x / length, y / length];
};

/** A Bezier curve of any degree, without its first point, which the piece before it has drawn */
const curve = (...points: Point[]): Step[] =>
  steps((t) => {
    let left = points;
    let along: Point = [0, 0];
    while (left.length > 1) {
      if (left.length === 2) along = unit(left[1][0] - left[0][0], left[1][1] - left[0][1]);
      left = left.slice(1).map((to, i): Point => {
        const from = left[i];
        return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
      });
    }
    return { at: left[0], along };
  }, 1);

/** The dome and its rounded bottom, clockwise */
const BODY: Step[] = [
  ...curve([8, 34], [8, 18], [16, 9], [28, 9]),
  ...curve([28, 9], [40, 9], [48, 18], [48, 34]),
  ...curve([48, 34], [48, 38], [44, 38]),
  ...curve([44, 38], [12, 38]),
  ...curve([12, 38], [8, 38], [8, 34]),
];
const CLAPPER: Step[] = [
  { at: [22, 43], along: unit(1, 1) },
  ...curve([22, 43], [28, 49], [34, 43]),
];

/** To the left of the way a line goes, which is outward on a shape drawn clockwise */
const beside = ({ at: [x, y], along: [dx, dy] }: Step, by: number): Point => [
  x + dy * by,
  y - dx * by,
];

/** Half a circle from one side of a line's end to the other */
function cap(end: Step, turned: number): Point[] {
  const [x, y] = beside(end, (LINE / 2) * turned);
  const start = Math.atan2(y - end.at[1], x - end.at[0]);
  return steps((t) => [
    end.at[0] + (LINE / 2) * Math.cos(start + Math.PI * t),
    end.at[1] + (LINE / 2) * Math.sin(start + Math.PI * t),
  ]);
}

/** A line with round ends */
const line = (path: Step[]): Point[] => [
  ...path.map((step) => beside(step, LINE / 2)),
  ...cap(path[path.length - 1], 1),
  ...[...path].reverse().map((step) => beside(step, -LINE / 2)),
  ...cap(path[0], -1),
];

/** Clockwise, so a reversed one is a hole in what is around it */
const circle = (cx: number, cy: number, r: number): Point[] =>
  Array.from({ length: PIECES * 2 }, (_, i) => {
    const angle = (Math.PI * i) / PIECES;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });

const outline = (by: number) => BODY.map((step) => beside(step, by));

const SHAPES = {
  on: [outline(LINE / 2), circle(28, 5, 4 + LINE / 2), line(CLAPPER)],
  off: [
    outline(LINE / 2),
    outline(-LINE / 2).reverse(),
    circle(28, 5, 4 + LINE / 2),
    circle(28, 5, 4 - LINE / 2).reverse(),
    line(CLAPPER),
  ],
};

/**
 * Turns the shapes, and centers what they then cover. The switch turns a bell around its own
 * middle, which would leave one that is off beside the middle of the round button.
 */
function path(shapes: Point[][], degrees: number): string {
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const turned = shapes.map((points) =>
    points.map(([x, y]): Point => [(x * cos - y * sin) * SCALE, (x * sin + y * cos) * SCALE])
  );
  const center = (side: 0 | 1) => {
    const all = turned.flat().map((point) => point[side]);
    return (Math.min(...all) + Math.max(...all)) / 2;
  };
  const [dx, dy] = [-center(0), SYMBOL_MIDDLE - center(1)];
  const at = ([x, y]: Point) => `${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}`;
  return turned.map((points) => `M${points.map(at).join('L')}Z`).join('');
}

export const bellOnSymbol = () => symbolTemplate(path(SHAPES.on, 0), MARGIN);
export const bellOffSymbol = () => symbolTemplate(path(SHAPES.off, TIPPED_OVER), MARGIN);
