import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import appConfig from '../app.json';
import { SOUNDS } from './sounds';
import { DEFAULT_SETTINGS } from './types';

const FOLDER = join(__dirname, '../assets/sounds');
const files = SOUNDS.map((sound) => `${sound.value}.wav`).sort();

const plugin = appConfig.expo.plugins.find(
  (entry) => Array.isArray(entry) && typeof entry[1] === 'object' && 'sounds' in entry[1]
) as [string, { sounds: string[] }];

test('every sound in the picker is bundled for alarms, and nothing else is', () => {
  // A sound missing from app.json previews fine, but the alarm rings with the system default
  expect([...plugin[1].sounds].sort()).toEqual(files.map((file) => `./assets/sounds/${file}`));
  expect(readdirSync(FOLDER).filter((file) => file.endsWith('.wav'))).toEqual(files);
});

test('sounds are not also bundled with the JavaScript', () => {
  // Every require() adds a second copy, about 50 MB for the whole set
  expect(readFileSync(join(__dirname, 'sounds.generated.ts'), 'utf8')).not.toContain('require(');
});

test('sounds have different names, and ones Android accepts', () => {
  expect(new Set(SOUNDS.map((sound) => sound.label)).size).toBe(SOUNDS.length);
  expect(files.filter((file) => !/^[a-z][a-z0-9_]*\.wav$/.test(file))).toEqual([]);
});

test('the default sound exists', () => {
  expect(existsSync(join(FOLDER, `${DEFAULT_SETTINGS.defaultSoundId}.wav`))).toBe(true);
});

test('every sound has a length and a shape to draw', () => {
  for (const { seconds, shape } of SOUNDS) {
    expect(seconds).toBeGreaterThan(0);
    expect(shape).toMatch(/^[1-9]{30}$/);
  }
});
