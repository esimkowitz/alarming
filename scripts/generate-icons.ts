/**
 * Icon Generation Script for Android + Misc Assets
 *
 * Generates Android-specific icons and other assets from the Icon Composer source image.
 * iOS icons are managed via Apple's Icon Composer in assets/images/app-icon.icon/.
 *
 * Output:
 * - adaptive-icon.png: Android adaptive icon foreground (with safe zone padding)
 * - monochrome-icon.png: Android themed icon (white silhouette, same safe zone)
 * - favicon.png: Web favicon (48x48)
 *
 * Run with: task generate:icons
 */

import { existsSync, mkdirSync, statSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SOURCE_ICON = join(ROOT, 'assets', 'images', 'icon.png');
const OUTPUT_DIR = join(ROOT, 'assets', 'images');

mkdirSync(OUTPUT_DIR, { recursive: true });

async function generateIcons() {
  console.log('Loading source icon...');

  const metadata = await sharp(SOURCE_ICON).metadata();
  console.log(`Source: ${metadata.width}x${metadata.height}, ${metadata.format}`);

  const targetSize = 1024;
  const safeZonePercent = 0.6; // Icon fills 60% of canvas (Android safe zone)

  const iconSize = Math.round(targetSize * safeZonePercent);
  const basePadding = Math.round((targetSize - iconSize) / 2);

  // Android adaptive icon (with safe zone padding)
  console.log('\nGenerating Android adaptive icon...');
  console.log(`  Icon size: ${iconSize}px (${safeZonePercent * 100}% of ${targetSize}px canvas)`);
  console.log(`  Padding: ${basePadding}px`);

  const resizedIcon = await sharp(SOURCE_ICON)
    .resize(iconSize, iconSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resizedIcon, top: basePadding, left: basePadding }])
    .png({ compressionLevel: 9 })
    .toFile(join(OUTPUT_DIR, 'adaptive-icon.png'));
  console.log('  -> adaptive-icon.png');

  // Android monochrome icon (white silhouette, same safe zone as adaptive)
  console.log('\nGenerating Android monochrome icon...');

  // First resize to iconSize and convert to grayscale
  const monoResized = await sharp(SOURCE_ICON)
    .resize(iconSize, iconSize, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
    .flatten({ background: '#ffffff' })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Convert grayscale to white-on-transparent (invert brightness to alpha)
  const rgbaData = Buffer.alloc(monoResized.info.width * monoResized.info.height * 4);
  for (let i = 0; i < monoResized.data.length; i++) {
    const grayValue = monoResized.data[i];
    const pixelIndex = i * 4;
    rgbaData[pixelIndex] = 255; // R - white
    rgbaData[pixelIndex + 1] = 255; // G - white
    rgbaData[pixelIndex + 2] = 255; // B - white
    rgbaData[pixelIndex + 3] = 255 - grayValue; // A - inverted (dark=opaque, light=transparent)
  }

  // Create the silhouette at iconSize
  const monoIcon = await sharp(rgbaData, {
    raw: {
      width: monoResized.info.width,
      height: monoResized.info.height,
      channels: 4,
    },
  })
    .png()
    .toBuffer();

  // Composite onto transparent canvas with same padding as adaptive icon
  await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: monoIcon, top: basePadding, left: basePadding }])
    .png({ compressionLevel: 9 })
    .toFile(join(OUTPUT_DIR, 'monochrome-icon.png'));
  console.log('  -> monochrome-icon.png');

  // Favicon (48x48)
  console.log('\nGenerating favicon...');
  await sharp(SOURCE_ICON)
    .resize(48, 48, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: '#ffffff' })
    .png({ compressionLevel: 9 })
    .toFile(join(OUTPUT_DIR, 'favicon.png'));
  console.log('  -> favicon.png (48x48)');

  // Print file sizes
  console.log('\n--- File Sizes ---');
  const files = ['adaptive-icon.png', 'monochrome-icon.png', 'favicon.png'];

  for (const file of files) {
    const filePath = join(OUTPUT_DIR, file);
    if (existsSync(filePath)) {
      const stats = statSync(filePath);
      console.log(`  ${file}: ${(stats.size / 1024).toFixed(1)} KB`);
    }
  }

  console.log('\nDone! Android and misc icons generated.');
  console.log('Note: iOS icons are managed via Icon Composer in assets/images/app-icon.icon/');
}

generateIcons().catch((err) => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
