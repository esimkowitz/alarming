import Colors, { bandFor, Brand, Scanner, type ColorSchemeName } from './Colors';

/** WCAG contrast ratio of two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, blue] = [1, 3, 5].map((at) => {
      const value = parseInt(hex.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** What a see-through rgba() colour looks like on a #RRGGBB one. */
function over(rgba: string, hex: string): string {
  const [r, g, b, alpha] = rgba.match(/[\d.]+/g)!.map(Number);
  const mixed = [r, g, b].map((value, index) => {
    const below = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
    return Math.round(value * alpha + below * (1 - alpha));
  });
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

describe.each<ColorSchemeName>(['light', 'dark'])('%s mode', (scheme) => {
  const colors = Colors[scheme];

  test('text is readable on the page', () => {
    for (const text of [colors.text, colors.secondaryText, colors.tint, colors.destructive]) {
      expect(contrast(text, colors.background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('text is readable on every band, challenge and code', () => {
    const surfaces = [
      ...Object.values(colors.bands),
      colors.bandOff,
      ...Object.values(colors.challenges),
      ...colors.codes,
      colors.chosen,
    ];
    for (const { background, text } of surfaces) {
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('both tabs are readable on Android', () => {
    const { background, text, selected, indicator } = colors.androidTabs;
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
    // Its name is on the bar, and its symbol on the pill
    expect(contrast(selected, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(selected, indicator)).toBeGreaterThanOrEqual(4.5);
  });

  test('marks that are not filled can be seen', () => {
    expect(contrast(colors.unfilled, colors.background)).toBeGreaterThanOrEqual(2.5);
  });

  test('text and buttons are readable while waking up', () => {
    const { wake } = colors;
    for (const background of [...wake.steps, wake.check]) {
      expect(contrast(wake.text, background)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(wake.buttonText, wake.button)).toBeGreaterThanOrEqual(4.5);
  });

  test('tips stand out, and are readable', () => {
    const { tip } = colors;
    expect(contrast(tip.background, colors.background)).toBeGreaterThanOrEqual(3);
    expect(contrast(tip.text, tip.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(tip.buttonText, tip.button)).toBeGreaterThanOrEqual(4.5);
  });

  test('number keys and pictures on cards are readable', () => {
    const { wake } = colors;
    for (const step of wake.steps) {
      expect(contrast(wake.text, over(wake.key, step))).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(Brand.ink, wake.cards.found)).toBeGreaterThanOrEqual(4.5);
  });
});

test('white is readable on the reds', () => {
  expect(contrast('#FFFFFF', Brand.deepRed)).toBeGreaterThanOrEqual(4.5);
  // Symbols need less than words
  expect(contrast('#FFFFFF', Brand.red)).toBeGreaterThanOrEqual(3);
});

test('text and the light button are readable while scanning', () => {
  expect(contrast(Scanner.text, Scanner.background)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(Scanner.text, Scanner.camera)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(Brand.ink, Brand.gold)).toBeGreaterThanOrEqual(4.5);
});

test('the gold ringer of a bell that is on can be seen on every dark band', () => {
  const dark = [...Object.values(Colors.dark.bands), Colors.light.bands.dawn];
  for (const { background } of dark) {
    expect(contrast(Brand.gold, background)).toBeGreaterThanOrEqual(3);
  }
});

test('bands get lighter through the morning, and evenings have their own', () => {
  expect([4, 6].map((hour) => bandFor(hour, 15))).toEqual(['dawn', 'dawn']);
  expect(bandFor(6, 30)).toBe('morning');
  expect(bandFor(8, 59)).toBe('morning');
  expect(bandFor(9, 0)).toBe('day');
  expect(bandFor(17, 30)).toBe('evening');
  expect(bandFor(23, 0)).toBe('dawn');
});
