#!/usr/bin/env node
/**
 * Icon Generation Script for Android + Misc Assets
 *
 * Generates Android-specific icons and other assets from the Icon Composer source image.
 * iOS icons are managed via Apple's Icon Composer in assets/images/app-icon.icon/.
 *
 * Output:
 * - adaptive-icon.png: Android adaptive icon foreground (direct copy, no padding)
 * - monochrome-icon.png: Android themed icon (white silhouette on transparent)
 * - favicon.png: Web favicon (48x48)
 * - splash-icon.png: Splash screen icon (slightly cropped)
 * - icon-readme.png: Cropped icon for README
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SOURCE_ICON = path.join(
  __dirname,
  '..',
  'assets',
  'images',
  'app-icon.icon',
  'Assets',
  'alarming-icon.png'
);
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'images');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

async function generateIcons() {
  console.log('Loading source icon...');

  const sourceImage = sharp(SOURCE_ICON);
  const metadata = await sourceImage.metadata();
  console.log(`Source: ${metadata.width}x${metadata.height}, ${metadata.format}`);

  const targetSize = 1024;

  // Android adaptive icon (direct copy, no padding - source is already sized correctly)
  console.log('\nGenerating Android adaptive icon...');
  await sharp(SOURCE_ICON)
    .resize(targetSize, targetSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'adaptive-icon.png'));
  console.log('  -> adaptive-icon.png');

  // Android monochrome icon (white silhouette on transparent)
  console.log('\nGenerating Android monochrome icon...');

  // Get the grayscale image as raw pixels
  const monoResized = await sharp(SOURCE_ICON)
    .resize(targetSize, targetSize, { fit: 'contain', background: { r: 255, g: 255, b: 255 } })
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

  await sharp(rgbaData, {
    raw: {
      width: monoResized.info.width,
      height: monoResized.info.height,
      channels: 4,
    },
  })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'monochrome-icon.png'));
  console.log('  -> monochrome-icon.png');

  // Create trimmed version for favicon, splash, and readme
  console.log('\nGenerating cropped icons (favicon, splash, readme)...');
  const trimmed = await sharp(SOURCE_ICON).trim().toBuffer();

  // Favicon (48x48, cropped)
  await sharp(trimmed)
    .resize(48, 48, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: '#ffffff' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'favicon.png'));
  console.log('  -> favicon.png (48x48)');

  // Splash icon (cropped, full size)
  await sharp(trimmed)
    .resize(targetSize, targetSize, { fit: 'inside', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'splash-icon.png'));
  console.log('  -> splash-icon.png');

  // README icon (cropped, smaller)
  await sharp(trimmed)
    .resize(512, 512, { fit: 'inside' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'icon-readme.png'));
  console.log('  -> icon-readme.png');

  // Print file sizes
  console.log('\n--- File Sizes ---');
  const files = [
    'adaptive-icon.png',
    'monochrome-icon.png',
    'favicon.png',
    'splash-icon.png',
    'icon-readme.png',
  ];

  for (const file of files) {
    const filePath = path.join(OUTPUT_DIR, file);
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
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
