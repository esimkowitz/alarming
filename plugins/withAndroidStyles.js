/** Gives the Android app a Material 3 theme, which the native controls need. */
const { withAndroidStyles } = require('expo/config-plugins');

module.exports = function withCustomAndroidStyles(config) {
  return withAndroidStyles(config, (config) => {
    const styles = config.modResults;

    if (styles.resources.style) {
      const appTheme = styles.resources.style.find((style) => style.$.name === 'AppTheme');
      if (appTheme) {
        appTheme.$.parent = 'Theme.Material3.DayNight.NoActionBar';

        // Expo's own color would replace the ones Material 3 picks for light and dark mode
        if (appTheme.item) {
          appTheme.item = appTheme.item.filter((item) => item.$.name !== 'colorPrimary');
        }
      }
    }

    return config;
  });
};
