/**
 * The clock of the icon as a custom SF Symbol, which is all that Control Center can show: one color,
 * filled shapes, in Apple's template. Coordinates are those of the clock in the app icon.
 */

type Point = [number, number];

/** How far a cubic's control points are from its ends, to draw a quarter circle */
const ARC = 0.5523;
/** From the icon's units to the template's, and where its baseline is */
const SCALE = 0.141;
const BASELINE_SHIFT = -28.5;

const at = ([x, y]: Point) =>
  `${(x * SCALE).toFixed(2)} ${(y * SCALE + BASELINE_SHIFT).toFixed(2)}`;
const curve = (a: Point, b: Point, end: Point) => `C${at(a)} ${at(b)} ${at(end)}`;

/** Shapes that wind the same way join, and one that winds the other way inside them is a hole. */
function circle(cx: number, cy: number, r: number, hole = false): string {
  const k = r * ARC;
  const side = hole ? -1 : 1;
  const p = (x: number, y: number): Point => [cx + x * side, cy + y];
  return [
    `M${at(p(0, -r))}`,
    curve(p(k, -r), p(r, -k), p(r, 0)),
    curve(p(r, k), p(k, r), p(0, r)),
    curve(p(-k, r), p(-r, k), p(-r, 0)),
    curve(p(-r, -k), p(-k, -r), p(0, -r)),
    'Z',
  ].join('');
}

/** A line with round ends, such as a hand or a foot */
function stick([x1, y1]: Point, [x2, y2]: Point, width: number): string {
  const r = width / 2;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  // Along the line, and across it
  const p = (x: number, y: number, along: number, across: number): Point => [
    x + ux * along + uy * across,
    y + uy * along - ux * across,
  ];
  const k = r * ARC;
  return [
    `M${at(p(x1, y1, 0, r))}`,
    `L${at(p(x2, y2, 0, r))}`,
    curve(p(x2, y2, k, r), p(x2, y2, r, k), p(x2, y2, r, 0)),
    curve(p(x2, y2, r, -k), p(x2, y2, k, -r), p(x2, y2, 0, -r)),
    `L${at(p(x1, y1, 0, -r))}`,
    curve(p(x1, y1, -k, -r), p(x1, y1, -r, -k), p(x1, y1, -r, 0)),
    curve(p(x1, y1, -r, k), p(x1, y1, -k, r), p(x1, y1, 0, r)),
    'Z',
  ].join('');
}

/** A bell, turned to one side. Lifted off the clock a little, so that the two do not run together. */
function bell(degrees: number): string {
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const p = (x: number, y: number): Point => {
    const lifted = y - 405;
    return [x * cos - lifted * sin, x * sin + lifted * cos];
  };
  return [
    `M${at(p(-138, 0))}`,
    curve(p(-138, -92), p(-78, -146), p(0, -146)),
    curve(p(78, -146), p(138, -92), p(138, 0)),
    curve(p(138, 17), p(129, 26), p(112, 26)),
    `L${at(p(-112, 26))}`,
    curve(p(-129, 26), p(-138, 17), p(-138, 0)),
    'Z',
  ].join('');
}

const PATH = [
  circle(0, 0, 330),
  circle(0, 0, 258, true),
  // Startled, as on the icon
  circle(-108, -44, 66),
  circle(108, -44, 66),
  circle(0, 138, 62),
  // The hands, as on the icon
  stick([0, -10], [0, -188], 34),
  stick([0, -10], [-30, 44], 40),
  stick([-170, 285], [-228, 378], 92),
  stick([170, 285], [228, 378], 92),
  bell(-39),
  bell(39),
].join('');

/** Half the width of the drawing, and room beside it, in the template's units */
const MARGIN = 58;
const CENTER = 1400;

const guide = (id: string, x1: number, y1: number, x2: number, y2: number) =>
  `    <line id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#27AAE1" stroke-width="0.5"/>`;

/**
 * The three sizes of the template: Xcode asks for every one, and apple-targets knows a template by
 * the small one. Each is scaled around the middle of the capitals, and has its own baseline.
 */
const SIZES = [
  { name: 'S', scale: 0.787, baseline: 696 },
  { name: 'M', scale: 1, baseline: 1126 },
  { name: 'L', scale: 1.29, baseline: 1556 },
];
const CAP_HEIGHT = 70.459;

/** One weight, from which the system makes the others by scaling */
export const clockSymbol = () => `<?xml version="1.0" encoding="UTF-8"?>
<!-- Written by task generate:icons -->
<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="3300" height="2200">
  <g id="Notes">
    <rect id="artboard" x="0" y="0" width="3300" height="2200" fill="white"/>
    <text id="template-version" x="3036" y="1933">Template v.3.0</text>
  </g>
  <g id="Guides">
${SIZES.flatMap(({ name, scale, baseline }) => {
  const margin = MARGIN * scale;
  const capline = baseline - CAP_HEIGHT;
  return [
    guide(`Baseline-${name}`, 263, baseline, 3036, baseline),
    guide(`Capline-${name}`, 263, capline, 3036, capline),
    guide(
      `left-margin-Regular-${name}`,
      CENTER - margin,
      capline - 25,
      CENTER - margin,
      baseline + 24
    ),
    guide(
      `right-margin-Regular-${name}`,
      CENTER + margin,
      capline - 25,
      CENTER + margin,
      baseline + 24
    ),
  ];
}).join('\n')}
  </g>
  <g id="Symbols">
${SIZES.map(({ name, scale, baseline }) => {
  const y = baseline - (CAP_HEIGHT / 2) * (1 - scale);
  return `    <g id="Regular-${name}" transform="matrix(${scale} 0 0 ${scale} ${CENTER} ${y})">
      <path d="${PATH}"/>
    </g>`;
}).join('\n')}
  </g>
</svg>
`;
