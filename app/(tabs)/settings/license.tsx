import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { PAGE_MARGIN } from '@/constants/Layout';
import { paragraphs } from '@/lib/licenses';
import { LICENSE_SECTIONS, LICENSE_TEXTS } from '@/lib/licenses.generated';

/** One entry of the list, with the full text of its license */
export default function LicenseScreen() {
  const { section, name } = useLocalSearchParams<{ section: string; name: string }>();
  const colors = Colors[useColorScheme()];
  const { insets, paddingTop } = usePageLayout();

  const entry = LICENSE_SECTIONS.find(({ title }) => title === section)?.data.find(
    (item) => item.name === name
  );
  if (!entry) return null;

  const texts = [entry.details ?? '', ...entry.texts.map((index) => LICENSE_TEXTS[index])];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        gap: 12,
        paddingTop,
        paddingBottom: insets.bottom + 24,
        paddingLeft: PAGE_MARGIN,
        paddingRight: insets.right + PAGE_MARGIN,
      }}
      contentInsetAdjustmentBehavior="never"
    >
      <Text
        accessibilityRole="header"
        style={[styles.name, { color: colors.text }]}
        maxFontSizeMultiplier={1.4}
      >
        {entry.name}
      </Text>
      <Text style={[styles.license, { color: colors.text }]}>{entry.license}</Text>
      {texts.flatMap(paragraphs).map((paragraph, index) => (
        <Text key={index} selectable style={[styles.text, { color: colors.text }]}>
          {paragraph}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  name: {
    ...displayText(30),
  },
  license: {
    fontFamily: Fonts.bold,
    fontSize: 17,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
  },
});
