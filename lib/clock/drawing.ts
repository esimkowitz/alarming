/**
 * The clock as SVG elements in plain data, around his middle. The app and the website both draw him
 * from these, so nothing here may need React or anything else of the app. The app icon is artwork of
 * its own, with softer shadows: `assets/images/icon-source/clock.svg`.
 */
import { EYE, type EyeAt, FACE_LINE, FACES, HANDS, type Mood } from './faces';

type Tag = 'circle' | 'defs' | 'g' | 'linearGradient' | 'path' | 'radialGradient' | 'rect' | 'stop';
/** Attributes have the names that React gives them, such as `strokeWidth` */
export type Shape = [tag: Tag, attributes: Record<string, string | number>, children?: Shape[]];

export const VIEW_BOX = '-512 -514 1024 1024';

/**
 * How strong his two shifted copies are, and those of a text seen double. Each shows through the
 * other where they cross. The icon and the website's styles repeat it.
 */
export const GHOST_OPACITY = 0.75;

const FEET = 'M-165 268L-218 352M165 268L218 352';
const BELL =
  'M-138 0C-138-92-78-146 0-146C78-146 138-92 138 0Q138 26 112 26L-112 26Q-138 26-138 0Z';
/** Where each bell is */
const BELLS = [-39, 39].map((angle) => `rotate(${angle}) translate(0 -352)`);

const shine = (id: string, [cx, cy, r]: number[], colors: string[]): Shape => [
  'radialGradient',
  { id, cx, cy, r },
  colors.map((stopColor, index) => ['stop', { offset: index / 2, stopColor }]),
];

/** The gradients he is painted with. Names are for the whole page, so `id` keeps those of each clock apart. */
export const paints = (id: string): Shape => [
  'defs',
  {},
  [
    shine(`${id}rim`, [0.36, 0.22, 0.92], ['#FF7A5E', '#EE4438', '#A81E3C']),
    shine(`${id}bell`, [0.36, 0.2, 0.95], ['#FFE680', '#FFBE33', '#E57A1C']),
    shine(`${id}dial`, [0.42, 0.26, 0.82], ['#FFE08A', '#FFC45C', '#F59B4B']),
    shine(`${id}pupil`, [0.5, 0, 1], ['#5A4148', '#44303A', '#2E1D26']),
    shine(`${id}mouth`, [0.5, 0, 1], ['#5B1430', '#87233E', '#B3324C']),
    [
      'linearGradient',
      { id: `${id}foot`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 270, x2: 0, y2: 400 },
      [
        ['stop', { offset: 0, stopColor: '#A81E3C' }],
        ['stop', { offset: 0.55, stopColor: '#EE4438' }],
      ],
    ],
  ],
];

const line = (d: string, strokeWidth: number, stroke: string, opacity = 1): Shape => [
  'path',
  { d, fill: 'none', stroke, strokeWidth, strokeLinecap: 'round', opacity },
];

/** The two shifted copies of a startled clock: red to the left, teal to the right */
export const GHOSTS = [
  { side: -1, color: '#EE4438' },
  { side: 1, color: '#1E93A5' },
].map(({ side, color }) => ({
  fill: color,
  opacity: GHOST_OPACITY,
  transform: `translate(${82 * side} 4) rotate(${5 * side})`,
}));

/** All of him in one color, for a shifted copy */
export const outline = (fill: string): Shape[] => [
  line(FEET, 96, fill),
  ['circle', { r: 330, fill }],
  ...BELLS.map((transform): Shape => [
    'g',
    { transform },
    [
      ['circle', { cy: -150, r: 27, fill }],
      ['path', { d: BELL, fill }],
    ],
  ]),
];

/** Everything but his face and hands */
export const body = (id: string): Shape[] => [
  line(FEET, 96, `url(#${id}foot)`),
  ...BELLS.map((transform): Shape => [
    'g',
    { transform },
    [
      ['rect', { x: -17, y: -6, width: 34, height: 80, rx: 10, fill: '#B9853A' }],
      ['circle', { cy: -150, r: 27, fill: `url(#${id}bell)` }],
      ['path', { d: BELL, fill: `url(#${id}bell)` }],
      line('M-96-52Q-78-102-28-118', 20, '#fff', 0.55),
    ],
  ]),
  ['circle', { r: 330, fill: `url(#${id}rim)` }],
  line('M-262-146A300 300 0 0 1-96-284', 22, '#fff', 0.5),
  ['circle', { r: 268, fill: `url(#${id}dial)` }],
  ...Array.from({ length: 12 }, (_, tick): Shape => {
    const isQuarter = tick % 3 === 0;
    const size = { x: -7, y: -250, width: 14, height: isQuarter ? 34 : 22, rx: 7 };
    const opacity = isQuarter ? 0.95 : 0.55;
    return ['rect', { ...size, fill: '#5A3438', opacity, transform: `rotate(${tick * 30})` }];
  }),
];

/** An eye without its pupil */
export const eyeWhite = ({ x }: EyeAt) => ({ cx: x, cy: EYE.y, r: EYE.radius, fill: '#fff' });

/** The pupil of an eye, where it is when he looks nowhere else */
export const pupilOf = ({ x, dx = 0, dy = EYE.dy }: EyeAt) => ({
  cx: x + dx,
  cy: EYE.y + dy,
  r: EYE.pupil,
});

/** A face without its eyes */
export const expression = (mood: Mood, id: string): Shape[] => {
  const { lines, mouth } = FACES[mood];
  return [
    ...lines.map(({ d, width }) => line(d, width, FACE_LINE)),
    ...(mouth ? [['path', { d: mouth, fill: `url(#${id}mouth)` }] satisfies Shape] : []),
  ];
};

/** What the hands turn around */
export const cap = HANDS.cap.map(({ radius, color }): Shape => [
  'circle',
  { r: radius, fill: color },
]);
