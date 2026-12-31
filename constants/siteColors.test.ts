import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import Colors from '@/constants/Colors';

const css = readFileSync(join(__dirname, '../site/src/home.css'), 'utf-8');

// The dark ones come second, and only where they differ
const valuesOf = (name: string) =>
  [...css.matchAll(new RegExp(`--${name}: (#.+);`, 'g'))].map(([, value]) => value);

/** A color as `#rrggbb`, as the website also writes `#fff` */
const full = (hex: string) => hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3').toUpperCase();

test('the challenges have the same colors on the website', () => {
  const onSite = {
    math: 'math',
    qr: 'scan',
    memory: 'memory',
    nfc: 'tag',
    typing: 'typing',
    maze: 'maze',
  };

  (['light', 'dark'] as const).forEach((scheme, index) => {
    const at = (name: string) => full(valuesOf(name)[index] ?? valuesOf(name)[0]);
    const site = Object.fromEntries(
      Object.entries(onSite).map(([type, name]) => [
        type,
        { background: at(name), text: at(`${name}-text`) },
      ])
    );
    expect(site).toEqual(Colors[scheme].challenges);
  });
});
