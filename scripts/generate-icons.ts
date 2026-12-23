/**
 * Icon Generation Script
 *
 * Renders every icon from the drawings in assets/images/icon-source/:
 * - clock.svg: The full-color clock
 * - clock-ios-mono.svg: High-contrast version for the iOS clear and tinted looks
 * - clock-android-mono.svg: One-color version for Android themed icons
 *
 * All three share the same 1024x1024 canvas and position.
 *
 * Output:
 * - app-icon.icon/Assets/*.png: Layers for the iOS icon. Its background colors are in icon.json
 * - app-icon-dev.icon: The same icon on orange, for local builds (Alarming Dev)
 * - icon.png: The clock on a transparent background (splash screen, README)
 * - adaptive-icon.png: Android adaptive icon foreground
 * - monochrome-icon.png: Android themed icon
 * - favicon.png: Web favicon (48x48)
 *
 * Run with: task generate:icons
 */

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES_DIR = join(ROOT, 'assets', 'images');
const SOURCE_DIR = join(IMAGES_DIR, 'icon-source');
const ICON_DIR = join(IMAGES_DIR, 'app-icon.icon');
const DEV_ICON_DIR = join(IMAGES_DIR, 'app-icon-dev.icon');
const LAYERS_DIR = join(ICON_DIR, 'Assets');

// Light and dark backgrounds of the dev icon, from top to bottom
const DEV_BACKGROUNDS = [
  ['srgb:1.00000,0.80000,0.50196,1.00000', 'srgb:0.94902,0.50196,0.20000,1.00000'],
  ['srgb:0.45098,0.22353,0.05098,1.00000', 'srgb:0.20000,0.09412,0.01961,1.00000'],
];

const SIZE = 1024;
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

// Android only guarantees a centered circle 61% as wide as the canvas. This is the largest the
// clock can be without its bells or feet leaving that circle.
const ANDROID_SCALE = 0.55;
const ANDROID_OFFSET = { left: 230, top: 249 };

const render = (name: string) => sharp(join(SOURCE_DIR, `${name}.svg`)).png();

/** Shrink the drawing into the area Android never crops. */
async function forAndroid(name: string): Promise<sharp.Sharp> {
  const artwork = await render(name)
    .resize(Math.round(SIZE * ANDROID_SCALE))
    .toBuffer();
  return sharp({
    create: { width: SIZE, height: SIZE, channels: 4, background: TRANSPARENT },
  }).composite([{ input: artwork, ...ANDROID_OFFSET }]);
}

/** Copy the finished iOS icon and change only its background. */
function generateDevIcon() {
  rmSync(DEV_ICON_DIR, { recursive: true, force: true });
  cpSync(ICON_DIR, DEV_ICON_DIR, { recursive: true });

  const path = join(DEV_ICON_DIR, 'icon.json');
  const icon = JSON.parse(readFileSync(path, 'utf8'));
  DEV_BACKGROUNDS.forEach((colors, index) => {
    icon['fill-specializations'][index].value['linear-gradient'] = colors;
  });
  writeFileSync(path, `${JSON.stringify(icon, null, 2)}\n`);
  console.log('  app-icon-dev.icon');
}

async function generateIcons() {
  mkdirSync(LAYERS_DIR, { recursive: true });

  const outputs: [string, sharp.Sharp][] = [
    [join(LAYERS_DIR, 'clock.png'), render('clock')],
    [join(LAYERS_DIR, 'clock-mono.png'), render('clock-ios-mono')],
    [join(IMAGES_DIR, 'icon.png'), render('clock')],
    [join(IMAGES_DIR, 'adaptive-icon.png'), await forAndroid('clock')],
    [join(IMAGES_DIR, 'monochrome-icon.png'), await forAndroid('clock-android-mono')],
    [join(IMAGES_DIR, 'favicon.png'), render('clock').resize(48, 48)],
  ];

  for (const [path, image] of outputs) {
    const { size } = await image.png({ compressionLevel: 9 }).toFile(path);
    console.log(`  ${path.slice(IMAGES_DIR.length + 1)}: ${(size / 1024).toFixed(1)} KB`);
  }
  generateDevIcon();
}

generateIcons().catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
