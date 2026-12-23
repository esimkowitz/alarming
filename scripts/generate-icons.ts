/**
 * Icon Generation Script for Android, Splash + Misc Assets
 *
 * The layers in assets/images/app-icon.icon/ (Apple Icon Composer) are the single
 * source for every icon. iOS uses that file directly; this script flattens the same
 * layers for everything else.
 *
 * Output:
 * - icon.png: The clock on a transparent background (splash screen, README)
 * - adaptive-icon.png: Android adaptive icon foreground (with safe zone padding)
 * - monochrome-icon.png: Android themed icon (white silhouette, same safe zone)
 * - favicon.png: Web favicon (48x48)
 *
 * Run with: task generate:icons
 */

import { readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import sharp, { type Blend } from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMAGES_DIR = join(ROOT, 'assets', 'images');
const LAYERS_DIR = join(IMAGES_DIR, 'app-icon.icon', 'Assets');

const SIZE = 1024;
const SAFE_ZONE = 0.6; // Android may crop anything outside the middle of the canvas
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

const readLayer = (name: string) => readFileSync(join(LAYERS_DIR, `${name}.svg`), 'utf-8');
const toWhite = (svg: string) => svg.replace(/#[0-9A-F]{6}/gi, '#FFFFFF');

/** Stack SVGs from back to front. */
async function flatten(layers: { svg: string; blend?: Blend }[]): Promise<Buffer> {
  return sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: TRANSPARENT } })
    .composite(layers.map(({ svg, blend }) => ({ input: Buffer.from(svg), blend })))
    .png()
    .toBuffer();
}

/** Trim to the artwork, then center it with `fill` of the canvas covered. */
async function center(image: Buffer, fill: number): Promise<Buffer> {
  const inner = Math.round(SIZE * fill);
  const padding = Math.round((SIZE - inner) / 2);
  const artwork = await sharp(image).trim({ background: TRANSPARENT }).toBuffer();
  return sharp(artwork)
    .resize(inner, inner, { fit: 'contain', background: TRANSPARENT })
    .extend({
      top: padding,
      left: padding,
      bottom: SIZE - inner - padding,
      right: SIZE - inner - padding,
      background: TRANSPARENT,
    })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function generateIcons() {
  const clock = await flatten([
    ...['arcs', 'feet', 'bells', 'body', 'face', 'eyes', 'hands'].map((name) => ({
      svg: readLayer(name),
    })),
  ]);

  // One color only: cut the face out of the clock, then draw the expression in the gap
  const silhouette = await flatten([
    ...['arcs', 'feet', 'bells', 'body'].map((name) => ({ svg: toWhite(readLayer(name)) })),
    { svg: readLayer('face'), blend: 'dest-out' },
    { svg: toWhite(readLayer('eyes')) },
    { svg: toWhite(readLayer('hands')) },
  ]);

  const outputs: [string, sharp.Sharp][] = [
    ['icon.png', sharp(await center(clock, 0.94))],
    ['adaptive-icon.png', sharp(await center(clock, SAFE_ZONE))],
    ['monochrome-icon.png', sharp(await center(silhouette, SAFE_ZONE))],
    ['favicon.png', sharp(await center(clock, 1)).resize(48, 48)],
  ];

  for (const [name, image] of outputs) {
    const { size } = await image.png({ compressionLevel: 9 }).toFile(join(IMAGES_DIR, name));
    console.log(`  ${name}: ${(size / 1024).toFixed(1)} KB`);
  }
}

generateIcons().catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
