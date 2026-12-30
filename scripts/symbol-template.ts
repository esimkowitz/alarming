/** Apple's template for a custom SF Symbol, around a drawing that is one path. */

const CAP_HEIGHT = 70.459;
const CENTER = 1400;

/** The middle of the capitals, measured from the baseline, which is where a drawing is centered */
export const SYMBOL_MIDDLE = -CAP_HEIGHT / 2;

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

/**
 * One weight, from which the system makes the others by scaling. `margin` is half the width of the
 * drawing and the room beside it, in the template's units.
 */
export const symbolTemplate = (
  path: string,
  margin: number
) => `<?xml version="1.0" encoding="UTF-8"?>
<!-- Written by task generate:icons -->
<svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="3300" height="2200">
  <g id="Notes">
    <rect id="artboard" x="0" y="0" width="3300" height="2200" fill="white"/>
    <text id="template-version" x="3036" y="1933">Template v.3.0</text>
  </g>
  <g id="Guides">
${SIZES.flatMap(({ name, scale, baseline }) => {
  const side = margin * scale;
  const capline = baseline - CAP_HEIGHT;
  return [
    guide(`Baseline-${name}`, 263, baseline, 3036, baseline),
    guide(`Capline-${name}`, 263, capline, 3036, capline),
    guide(`left-margin-Regular-${name}`, CENTER - side, capline - 25, CENTER - side, baseline + 24),
    guide(
      `right-margin-Regular-${name}`,
      CENTER + side,
      capline - 25,
      CENTER + side,
      baseline + 24
    ),
  ];
}).join('\n')}
  </g>
  <g id="Symbols">
${SIZES.map(({ name, scale, baseline }) => {
  const y = baseline - (CAP_HEIGHT / 2) * (1 - scale);
  return `    <g id="Regular-${name}" transform="matrix(${scale} 0 0 ${scale} ${CENTER} ${y})">
      <path d="${path}"/>
    </g>`;
}).join('\n')}
  </g>
</svg>
`;
