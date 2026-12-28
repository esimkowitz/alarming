import type { ExpoConfig } from 'expo/config';
import sharp from 'sharp';

import appConfig from './app.config';
import { expo as base } from './app.json';
import Colors from './constants/Colors';

function configFor(variant?: string, buildNumber?: string) {
  if (variant === undefined) delete process.env.APP_VARIANT;
  else process.env.APP_VARIANT = variant;
  if (buildNumber === undefined) delete process.env.BUILD_NUMBER;
  else process.env.BUILD_NUMBER = buildNumber;
  return appConfig({ config: base as Partial<ExpoConfig> } as Parameters<typeof appConfig>[0]);
}

const alarmPlugin = (config: ExpoConfig) =>
  config.plugins?.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-alarm')?.[1];

/** A forgotten setting must never replace the real app and its alarms. */
test('a build is the dev app unless it asks to be the real one', () => {
  const config = configFor();

  expect(config.name).toBe('Alarming Dev');
  expect(config.ios?.bundleIdentifier).toBe('app.alarming.dev');
  expect(config.android?.package).toBe('app.alarming.dev');
});

test('the dev app shares nothing with the real one', () => {
  const dev = configFor();
  const real = configFor('production');

  expect(alarmPlugin(dev)).toMatchObject({ iosAppGroupIdentifier: 'group.app.alarming.dev' });
  expect(alarmPlugin(real)).toMatchObject({ iosAppGroupIdentifier: 'group.app.alarming' });
  expect(dev.scheme).not.toBe(real.scheme);
  expect(dev.ios?.icon).not.toBe(real.ios?.icon);
});

test('the dev app keeps every other setting', () => {
  const sounds = (config: ExpoConfig) => (alarmPlugin(config) as { sounds: string[] }).sounds;

  expect(sounds(configFor())).toEqual(sounds(configFor('production')));
  expect(configFor().plugins).toHaveLength(base.plugins.length);
});

test('the real app is exactly app.json, plus the build number', () => {
  expect(configFor('production')).toEqual(base);
  expect(configFor('production', '87').ios).toEqual({ ...base.ios, buildNumber: '87' });
});

test('a misspelled variant is an error', () => {
  expect(() => configFor('prod')).toThrow('APP_VARIANT');
});

/** app.json cannot import the palette, and any other color would flash as the app opens. */
test('the splash screen has the background of the app', () => {
  const splash = base.plugins.find((plugin) => plugin[0] === 'expo-splash-screen')?.[1];

  expect(splash).toMatchObject({
    backgroundColor: Colors.light.background,
    dark: { backgroundColor: Colors.dark.background },
  });
});

/** Android shows only a circle of 192dp of the splash screen's icon, and cuts off the rest. */
test('the whole clock fits in the circle of the Android splash screen', async () => {
  const splash = base.plugins.find((plugin) => plugin[0] === 'expo-splash-screen')?.[1] as {
    image: string;
    imageWidth: number;
    android?: { imageWidth?: number };
  };
  const { data, info } = await sharp(splash.image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let farthest = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * info.channels + 3] === 0) continue;
      farthest = Math.max(
        farthest,
        Math.hypot(x + 0.5 - info.width / 2, y + 0.5 - info.height / 2)
      );
    }
  }

  const width = splash.android?.imageWidth ?? splash.imageWidth;
  expect((farthest / info.width) * width).toBeLessThan(192 / 2);
});

/** The extension works the group out from its own bundle ID, so the two have to match. */
test('the widgets share the group of the app', () => {
  // The plugin reads this file with require, as it is plain JavaScript
  // oxlint-disable-next-line typescript/no-require-imports
  const widgets = require('./targets/widgets/expo-target.config');

  for (const config of [configFor(), configFor('production')]) {
    expect(widgets(config).entitlements['com.apple.security.application-groups']).toEqual([
      `group.${config.ios?.bundleIdentifier}`,
    ]);
  }
});
