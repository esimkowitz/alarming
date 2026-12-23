import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SettingRow } from '@/components/SettingRow';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { useTargetsStore } from '@/lib/stores';

export default function SettingsScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const codes = useTargetsStore((state) => state.targets.length);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: belowTopEdge(insets.top),
        paddingBottom: insets.bottom + 24,
        paddingLeft: 24,
        paddingRight: insets.right + 24,
      }}
      contentInsetAdjustmentBehavior="never"
    >
      <Text
        accessibilityRole="header"
        style={[styles.headline, { color: colors.text }]}
        maxFontSizeMultiplier={1.2}
      >
        Settings
      </Text>
      <Text accessibilityRole="header" style={[styles.section, { color: colors.text }]}>
        Your alarms
      </Text>
      <SettingRow
        label="Codes and tags"
        value={codes === 0 ? 'None' : String(codes)}
        opens="screen"
        onPress={() => router.push('/settings/codes')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headline: {
    ...displayText(44),
  },
  section: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
  },
});
