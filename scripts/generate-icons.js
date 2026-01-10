#!/usr/bin/env node
/**
 * Icon Generation Script for Expo App
 *
 * Generates all required icon assets from a source PNG:
 * - iOS: Standard icon + iOS 18 dark/tinted variants
 * - Android: Adaptive icon foreground + monochrome for themed icons
 * - Web: Favicon
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SOURCE_ICON = path.join(__dirname, '..', 'alarming-updated.png');
const OUTPUT_DIR = path.join(__dirname, '..', 'assets', 'images');
const IOS_ICON_DIR = path.join(OUTPUT_DIR, 'app-icon.icon');

// Ensure output directories exist
fs.mkdirSync(IOS_ICON_DIR, { recursive: true });

async function generateIcons() {
  console.log('Loading source icon...');

  // Load and analyze the source image
  const sourceImage = sharp(SOURCE_ICON);
  const metadata = await sourceImage.metadata();
  console.log(`Source: ${metadata.width}x${metadata.height}, ${metadata.format}`);

  // Step 1: Trim whitespace/transparency and get the trimmed image
  console.log('\nTrimming margins...');
  // Use trim with threshold to handle both white backgrounds and transparency
  const trimmed = await sourceImage
    .trim({ threshold: 10 })
    .toBuffer({ resolveWithObject: true });

  console.log(`Trimmed to: ${trimmed.info.width}x${trimmed.info.height}`);

  // Calculate padding to center in 1024x1024 with some breathing room (5% padding)
  const targetSize = 1024;
  const padding = Math.floor(targetSize * 0.05); // 5% padding on each side
  const contentSize = targetSize - (padding * 2); // Size for the actual icon content

  // Scale the trimmed content to fit in the content area while maintaining aspect ratio
  const scale = contentSize / Math.max(trimmed.info.width, trimmed.info.height);
  const scaledWidth = Math.round(trimmed.info.width * scale);
  const scaledHeight = Math.round(trimmed.info.height * scale);

  // Create the base trimmed and centered icon (black on white for iOS standard)
  console.log('\nGenerating iOS standard icon...');
  const centeredIcon = await sharp(trimmed.data)
    .resize(scaledWidth, scaledHeight, { fit: 'inside' })
    .extend({
      top: Math.floor((targetSize - scaledHeight) / 2),
      bottom: Math.ceil((targetSize - scaledHeight) / 2),
      left: Math.floor((targetSize - scaledWidth) / 2),
      right: Math.ceil((targetSize - scaledWidth) / 2),
      background: { r: 255, g: 255, b: 255, alpha: 1 }
    })
    .flatten({ background: '#ffffff' }) // Ensure no transparency for iOS
    .png({ compressionLevel: 9 })
    .toBuffer();

  // Save iOS standard icon
  await sharp(centeredIcon)
    .toFile(path.join(OUTPUT_DIR, 'icon.png'));
  console.log('  -> icon.png (standard iOS icon)');

  // Also save to the .icon directory
  await sharp(centeredIcon)
    .toFile(path.join(IOS_ICON_DIR, 'icon.png'));
  console.log('  -> app-icon.icon/icon.png');

  // Step 2: Generate iOS dark mode icon (white on transparent/dark)
  console.log('\nGenerating iOS dark mode icon...');
  const darkIcon = await sharp(trimmed.data)
    .resize(scaledWidth, scaledHeight, { fit: 'inside' })
    .negate({ alpha: false }) // Invert colors (black -> white)
    .extend({
      top: Math.floor((targetSize - scaledHeight) / 2),
      bottom: Math.ceil((targetSize - scaledHeight) / 2),
      left: Math.floor((targetSize - scaledWidth) / 2),
      right: Math.ceil((targetSize - scaledWidth) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 1 }
    })
    .png({ compressionLevel: 9 })
    .toFile(path.join(IOS_ICON_DIR, 'icon-dark.png'));
  console.log('  -> app-icon.icon/icon-dark.png');

  // Step 3: Generate iOS tinted icon (grayscale silhouette)
  // For tinted icons, iOS applies its own tint, so we provide a grayscale version
  console.log('\nGenerating iOS tinted icon...');
  await sharp(trimmed.data)
    .resize(scaledWidth, scaledHeight, { fit: 'inside' })
    .grayscale()
    .extend({
      top: Math.floor((targetSize - scaledHeight) / 2),
      bottom: Math.ceil((targetSize - scaledHeight) / 2),
      left: Math.floor((targetSize - scaledWidth) / 2),
      right: Math.ceil((targetSize - scaledWidth) / 2),
      background: { r: 255, g: 255, b: 255, alpha: 1 }
    })
    .flatten({ background: '#ffffff' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(IOS_ICON_DIR, 'icon-tinted.png'));
  console.log('  -> app-icon.icon/icon-tinted.png');

  // Step 4: Generate Android adaptive icon (with safe zone padding)
  // Android adaptive icons need extra padding for the safe zone (66% visible area)
  console.log('\nGenerating Android adaptive icon...');
  const adaptivePadding = Math.floor(targetSize * 0.17); // ~17% padding for safe zone
  const adaptiveContentSize = targetSize - (adaptivePadding * 2);
  const adaptiveScale = adaptiveContentSize / Math.max(trimmed.info.width, trimmed.info.height);
  const adaptiveWidth = Math.round(trimmed.info.width * adaptiveScale);
  const adaptiveHeight = Math.round(trimmed.info.height * adaptiveScale);

  await sharp(trimmed.data)
    .resize(adaptiveWidth, adaptiveHeight, { fit: 'inside' })
    .extend({
      top: Math.floor((targetSize - adaptiveHeight) / 2),
      bottom: Math.ceil((targetSize - adaptiveHeight) / 2),
      left: Math.floor((targetSize - adaptiveWidth) / 2),
      right: Math.ceil((targetSize - adaptiveWidth) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 } // Transparent background
    })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'adaptive-icon.png'));
  console.log('  -> adaptive-icon.png');

  // Step 5: Generate Android monochrome icon (white on transparent for themed icons)
  console.log('\nGenerating Android monochrome icon...');

  // For monochrome icons, we need white silhouette on transparent background
  // The source is black on white, so we:
  // 1. Convert to grayscale
  // 2. Use brightness as alpha (black = opaque, white = transparent)
  // 3. Fill with white color

  // First resize and center the trimmed content
  const monoResized = await sharp(trimmed.data)
    .resize(adaptiveWidth, adaptiveHeight, { fit: 'inside' })
    .extend({
      top: Math.floor((targetSize - adaptiveHeight) / 2),
      bottom: Math.ceil((targetSize - adaptiveHeight) / 2),
      left: Math.floor((targetSize - adaptiveWidth) / 2),
      right: Math.ceil((targetSize - adaptiveWidth) / 2),
      background: { r: 255, g: 255, b: 255 }
    })
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Create a new buffer where:
  // - RGB is all white (255, 255, 255)
  // - Alpha is inverted grayscale value (black pixels become opaque, white becomes transparent)
  const rgbaData = Buffer.alloc(monoResized.info.width * monoResized.info.height * 4);
  for (let i = 0; i < monoResized.data.length; i++) {
    const grayValue = monoResized.data[i];
    const pixelIndex = i * 4;
    rgbaData[pixelIndex] = 255;     // R - white
    rgbaData[pixelIndex + 1] = 255; // G - white
    rgbaData[pixelIndex + 2] = 255; // B - white
    rgbaData[pixelIndex + 3] = 255 - grayValue; // A - inverted (black=255, white=0)
  }

  await sharp(rgbaData, {
    raw: {
      width: monoResized.info.width,
      height: monoResized.info.height,
      channels: 4
    }
  })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'monochrome-icon.png'));
  console.log('  -> monochrome-icon.png');

  // Step 6: Generate web favicon
  console.log('\nGenerating web favicon...');
  await sharp(trimmed.data)
    .resize(48, 48, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: '#ffffff' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUTPUT_DIR, 'favicon.png'));
  console.log('  -> favicon.png (48x48)');

  // Step 7: Generate splash icon (reuse the trimmed centered version)
  console.log('\nGenerating splash icon...');
  await sharp(centeredIcon)
    .toFile(path.join(OUTPUT_DIR, 'splash-icon.png'));
  console.log('  -> splash-icon.png');

  // Step 8: Create iOS icon Contents.json
  console.log('\nCreating iOS icon Contents.json...');
  const contentsJson = {
    images: [
      {
        filename: 'icon.png',
        idiom: 'universal',
        platform: 'ios',
        size: '1024x1024'
      },
      {
        appearances: [
          {
            appearance: 'luminosity',
            value: 'dark'
          }
        ],
        filename: 'icon-dark.png',
        idiom: 'universal',
        platform: 'ios',
        size: '1024x1024'
      },
      {
        appearances: [
          {
            appearance: 'luminosity',
            value: 'tinted'
          }
        ],
        filename: 'icon-tinted.png',
        idiom: 'universal',
        platform: 'ios',
        size: '1024x1024'
      }
    ],
    info: {
      author: 'generate-icons.js',
      version: 1
    }
  };

  fs.writeFileSync(
    path.join(IOS_ICON_DIR, 'Contents.json'),
    JSON.stringify(contentsJson, null, 2)
  );
  console.log('  -> app-icon.icon/Contents.json');

  // Print file sizes
  console.log('\n--- File Sizes ---');
  const files = [
    'icon.png',
    'adaptive-icon.png',
    'monochrome-icon.png',
    'favicon.png',
    'splash-icon.png',
    'app-icon.icon/icon.png',
    'app-icon.icon/icon-dark.png',
    'app-icon.icon/icon-tinted.png'
  ];

  for (const file of files) {
    const filePath = path.join(OUTPUT_DIR, file);
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      console.log(`  ${file}: ${(stats.size / 1024).toFixed(1)} KB`);
    }
  }

  console.log('\nDone! All icons generated successfully.');
}

generateIcons().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
