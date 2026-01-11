/**
 * Expo config plugin to customize Android styles.xml.
 *
 * This persists style changes across expo prebuild by modifying
 * styles.xml programmatically during the build process.
 */
const { withAndroidStyles } = require('@expo/config-plugins');

module.exports = function withCustomAndroidStyles(config) {
  return withAndroidStyles(config, (config) => {
    const styles = config.modResults;

    // Find the AppTheme style and set its parent to Material3
    if (styles.resources.style) {
      const appTheme = styles.resources.style.find((style) => style.$.name === 'AppTheme');
      if (appTheme) {
        appTheme.$.parent = 'Theme.Material3.DayNight.NoActionBar';
      }
    }

    return config;
  });
};
