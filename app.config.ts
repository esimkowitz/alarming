import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json describes the real app. Local builds become a separate app, Alarming
 * Dev, so that they never replace the real one or touch its alarms. Only
 * `task release` asks for the real app: a forgotten setting then makes an upload
 * fail, instead of overwriting someone's alarms.
 */
export default function appConfig({ config }: ConfigContext): ExpoConfig {
  const real = config as ExpoConfig;
  const variant = process.env.APP_VARIANT ?? 'dev';

  if (variant === 'production') {
    const buildNumber = process.env.BUILD_NUMBER;
    return buildNumber ? { ...real, ios: { ...real.ios, buildNumber } } : real;
  }
  if (variant !== 'dev') {
    throw new Error(`APP_VARIANT must be "dev" or "production", not "${variant}"`);
  }

  const id = `${real.ios?.bundleIdentifier}.dev`;
  return {
    ...real,
    name: `${real.name} Dev`,
    scheme: `${real.scheme}-dev`,
    ios: { ...real.ios, bundleIdentifier: id, icon: './assets/images/app-icon-dev.icon' },
    android: {
      ...real.android,
      package: id,
      adaptiveIcon: { ...real.android?.adaptiveIcon, backgroundColor: '#F2A65A' },
    },
    plugins: real.plugins?.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === 'expo-alarm'
        ? [plugin[0], { ...plugin[1], iosAppGroupIdentifier: `group.${id}` }]
        : plugin
    ),
  };
}
