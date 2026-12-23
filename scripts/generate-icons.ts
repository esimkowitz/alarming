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
 * - icon.png: The clock on a transparent background (splash screen, README)
 * - adaptive-icon.png: Android adaptive icon foreground
 * - monochrome-icon.png: Android themed icon
 * - favicon.png: Web favicon (48x48)
 *
 * Run with: task generate:icons
 */

import { mkdirSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES_DIR = join(ROOT, 'assets', 'images');
const SOURCE_DIR = join(IMAGES_DIR, 'icon-source');
const LAYERS_DIR = join(IMAGES_DIR, 'app-icon.icon', 'Assets');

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
}

generateIcons().catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
