import { useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Platform, SectionList, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import {
  CollapsingHeader,
  HeaderSpace,
  useHeaderScroll,
  useHeaderSizes,
} from '@/components/CollapsingHeader';
import { SettingRow } from '@/components/SettingRow';
import { useClockAntics } from '@/components/useClockAntics';
import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { LICENSE_SECTIONS } from '@/lib/licenses.generated';

const SECTIONS = LICENSE_SECTIONS.map(({ title, data }) => ({
  title,
  data: data.filter(({ platform }) => !platform || platform === Platform.OS),
}));

type Section = (typeof SECTIONS)[number];
const AnimatedSectionList = Animated.createAnimatedComponent(
  SectionList<Section['data'][number], Section>
);

/** Everything in the app that others made. Works offline, as most licenses ask for their text. */
export default function LicensesScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const { insets, isWide, paddingTop } = usePageLayout();
  const headerHeight = useHeaderHeight();
  const sizes = useHeaderSizes({ headerHeight });
  const { scrollY, onScroll } = useHeaderScroll();
  const antics = useClockAntics(true);

  const list = (
    <AnimatedSectionList
      style={{ backgroundColor: colors.background }}
      {...(!isWide && {
        onScroll,
        scrollEventThrottle: 16,
        snapToOffsets: [0, sizes.distance],
        snapToEnd: false,
      })}
      contentContainerStyle={{
        paddingTop: isWide ? paddingTop : 0,
        paddingBottom: insets.bottom + 24,
      }}
      contentInsetAdjustmentBehavior="never"
      stickySectionHeadersEnabled={false}
      sections={SECTIONS}
      keyExtractor={({ name }) => name}
      ListHeaderComponent={
        <>
          {!isWide && <HeaderSpace sizes={sizes} onPoke={antics.poke} />}
          <View style={[styles.side, { paddingRight: insets.right + 24 }]}>
            {isWide && (
              <Text
                accessibilityRole="header"
                style={[styles.headline, { color: colors.text }]}
                maxFontSizeMultiplier={1.4}
              >
                Licenses
              </Text>
            )}
            <Text style={[styles.words, { color: colors.text }]}>
              Alarming is built with the work of all these people. Thank you!
            </Text>
          </View>
        </>
      }
      renderSectionHeader={({ section }) => (
        <Text
          accessibilityRole="header"
          style={[styles.section, styles.side, { color: colors.text }]}
        >
          {section.title}
        </Text>
      )}
      renderItem={({ item, section }) => (
        <View style={[styles.side, { paddingRight: insets.right + 24 }]}>
          <SettingRow
            label={item.name}
            value={item.license}
            opens="screen"
            onPress={() =>
              router.push({
                pathname: '/settings/license',
                params: { section: section.title, name: item.name },
              })
            }
          />
        </View>
      )}
    />
  );

  if (isWide) return list;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <CollapsingHeader
        sizes={sizes}
        scrollY={scrollY}
        antics={antics}
        title={['Licenses']}
        accessory="readingGlasses"
        hour={0}
        minute={0}
      />
      {list}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  side: {
    paddingHorizontal: 24,
  },
  headline: {
    ...displayText(36),
  },
  words: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 8,
  },
  section: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    marginTop: 24,
    marginBottom: 8,
  },
});
