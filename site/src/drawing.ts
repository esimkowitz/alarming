/**
 * Draws the app's clock as SVG. The build puts him into the pages with this, and `clocks.ts` changes
 * his face with it.
 */
import {
  body,
  cap,
  expression,
  eyeWhite,
  GHOSTS,
  outline,
  paints,
  pupilOf,
  type Shape,
  VIEW_BOX,
} from '../../lib/clock/drawing';
import { FACES, handAngles, HANDS, type Mood } from '../../lib/clock/faces';

/** The others have the same name in SVG as in React */
const NAMES: Record<string, string> = {
  stopColor: 'stop-color',
  strokeLinecap: 'stroke-linecap',
  strokeWidth: 'stroke-width',
};
const attribute = ([name, value]: [string, string | number]) =>
  ` ${NAMES[name] ?? name}="${value}"`;

const toSvg = (shapes: Shape[]): string =>
  shapes
    .map(([tag, attributes, children = []]) => {
      const start = `<${tag}${Object.entries(attributes).map(attribute).join('')}`;
      return children.length ? `${start}>${toSvg(children)}</${tag}>` : `${start}/>`;
    })
    .join('');

/** What goes into `.face`. `id` is that of the clock, as his paints are his own. */
export const faceSvg = (mood: Mood, id: string) =>
  toSvg([
    ...FACES[mood].eyes.flatMap((eye): Shape[] => [
      ['circle', eyeWhite(eye)],
      ['circle', { ...pupilOf(eye), class: 'pupil', fill: `url(#${id}pupil)` }],
    ]),
    ...expression(mood, id),
  ]);

/** Where the hands are until the script turns them to the time */
export const DRAWN_AT = handAngles(7, 0);

const hand = (name: 'minute' | 'hour'): Shape => [
  'path',
  {
    class: name,
    d: `M0 0V-${HANDS[name].length}`,
    stroke: HANDS.color,
    strokeWidth: HANDS[name].width,
    strokeLinecap: 'round',
    style: `transform: rotate(${DRAWN_AT[name]}deg)`,
  },
];

interface Drawing {
  id: string;
  mood: Mood;
  size: number;
  /** Whether he answers a tap */
  isLively: boolean;
  /** What screen readers say. Without it, he is decoration. */
  label?: string;
}

export function clockSvg({ id, mood, size, isLively, label }: Drawing): string {
  const ghosts = GHOSTS.map((ghost): Shape => ['g', ghost, outline(ghost.fill)]);
  const meaning = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return [
    `<svg id="${id}" class="clock${isLively ? ' lively' : ''}" data-mood="${mood}" ${meaning}`,
    ` width="${size}" height="${size}" viewBox="${VIEW_BOX}">`,
    toSvg([paints(id)]),
    // Only startled he is seen double
    `<g class="ghosts"${mood === 'startled' ? '' : ' style="display: none"'}>${toSvg(ghosts)}</g>`,
    toSvg(body(id)),
    `<g class="face">${faceSvg(mood, id)}</g>`,
    toSvg([hand('minute'), hand('hour'), ...cap]),
    '</svg>',
  ].join('');
}

/**
 * Draws a clock where a page has `<!-- clock: <mood> <size> -->`. With `lively` after the size he
 * answers a tap, and with `: <words>` at the end he means something to a screen reader.
 */
export function withClocks(html: string): string {
  let count = 0;
  return html.replace(
    /<!-- clock: (\w+) (\d+)( lively)?(?:: (.+?))? -->/g,
    (_, mood: string, size: string, lively?: string, label?: string) => {
      if (!(mood in FACES)) throw new Error(`The clock has no face for ${mood}`);
      return clockSvg({
        id: `clock${count++}`,
        mood: mood as Mood,
        size: Number(size),
        isLively: lively !== undefined,
        label,
      });
    }
  );
}
