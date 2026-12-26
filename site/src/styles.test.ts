import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from 'vitest';

/** What a stylesheet sets, as "selector: property", with `background-color` as `background` */
function settings(file: string): Set<string> {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(readFileSync(resolve(import.meta.dirname, file), 'utf-8'));
  const found = new Set<string>();
  const read = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) read(rule.cssRules);
      if (!(rule instanceof CSSStyleRule)) continue;
      for (const property of Array.from(rule.style)) {
        const name = property.startsWith('--') ? property : property.split('-')[0];
        for (const selector of rule.selectorText.split(',')) {
          found.add(`${selector.trim()}: ${name}`);
        }
      }
    }
  };
  read(sheet.cssRules);
  return found;
}

// The build puts style.css, which every page shares, after home.css, and the dev server before it.
// So where both set the same thing with the same selector, the live site would look different.
test('the home page never needs its styles to come after the shared ones', () => {
  const shared = settings('style.css');
  const home = settings('home.css');
  expect(shared).toContain('body: background');
  expect(home).toContain('.hero: background');
  expect([...home].filter((setting) => shared.has(setting))).toEqual([]);
});
