/**
 * Expo config plugin to copy themed iOS app icons to the Xcode project.
 *
 * iOS 18+ supports appearance-aware app icons (light/dark/tinted).
 * This plugin copies our pre-generated themed icons from assets/images/app-icon.icon/
 * to the iOS project's AppIcon.appiconset during prebuild.
 */
const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withAppIcon(config) {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const projectName = config.modRequest.projectName;

      const sourceDir = path.join(projectRoot, 'assets/images/app-icon.icon');
      const targetDir = path.join(
        projectRoot,
        'ios',
        projectName,
        'Images.xcassets/AppIcon.appiconset'
      );

      // Ensure target directory exists
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      // Copy all files from source to target
      const files = fs.readdirSync(sourceDir);
      for (const file of files) {
        fs.copyFileSync(path.join(sourceDir, file), path.join(targetDir, file));
      }

      console.log(`[withAppIcon] Copied ${files.length} files to ${targetDir}`);

      return config;
    },
  ]);
};
