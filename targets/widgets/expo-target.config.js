/**
 * The widget extension: the countdown of an alarm, the widgets and the Control Center switch.
 *
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => {
  // The same group as the app's, which app.config.ts changes for the dev app
  const [, alarm] = config.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-alarm'
  );
  return {
    type: 'widget',
    name: 'widgets',
    displayName: config.name,
    bundleIdentifier: '.widgets',
    deploymentTarget: '26.1',
    frameworks: ['AlarmKit', 'AppIntents', 'SwiftUI', 'WidgetKit'],
    // Drawn by `task generate:icons` from the clock of the app icon
    images: {
      clock: '../../assets/images/widget-clock.png',
      clockMono: '../../assets/images/widget-clock-mono.png',
    },
    colors: {
      $accent: { light: '#A81E3C', dark: '#FF9B8A' },
      $widgetBackground: { light: '#A6E6E0', dark: '#0B2A33' },
    },
    entitlements: {
      'com.apple.security.application-groups': [alarm.iosAppGroupIdentifier],
    },
  };
};
