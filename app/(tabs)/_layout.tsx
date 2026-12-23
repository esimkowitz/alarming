import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';

import { PageLayer } from '@/components/PageLayer';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

/** On iPhone the screens run under the status bar and the tab bar */
const runsUnderBars = Platform.OS === 'ios';

export default function TabLayout() {
  const colors = Colors[useColorScheme()];
  const { background, text, selected, indicator } = colors.androidTabs;

  return (
    <PageLayer name="(tabs)">
      <NativeTabs
        minimizeBehavior="onScrollDown"
        tintColor={colors.tint}
        // Without these, Android takes its colors from the wallpaper
        {...(Platform.OS === 'android' && {
          backgroundColor: background,
          iconColor: { default: text, selected },
          labelStyle: { default: { color: text }, selected: { color: selected } },
          indicatorColor: indicator,
          rippleColor: indicator,
        })}
      >
        <NativeTabs.Trigger name="alarms" disableAutomaticContentInsets={runsUnderBars}>
          <NativeTabs.Trigger.Icon sf={{ default: 'bell', selected: 'bell.fill' }} md="alarm" />
          <NativeTabs.Trigger.Label>Alarms</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        {/* Android does not record mornings yet */}
        <NativeTabs.Trigger
          name="mornings"
          hidden={Platform.OS === 'android'}
          disableAutomaticContentInsets={runsUnderBars}
        >
          <NativeTabs.Trigger.Icon
            sf={{ default: 'sun.max', selected: 'sun.max.fill' }}
            md="sunny"
          />
          <NativeTabs.Trigger.Label>Mornings</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="settings" disableAutomaticContentInsets={runsUnderBars}>
          <NativeTabs.Trigger.Icon
            sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
            md="settings"
          />
          <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </PageLayer>
  );
}
