import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type Svg from 'react-native-svg';

import { BigButton } from '@/components/BigButton';
import { CodeLabel, LABEL } from '@/components/CodeLabel';
import { HeaderButton } from '@/components/HeaderButton';
import { OutlineButton } from '@/components/OutlineButton';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { displayText } from '@/constants/Fonts';
import { belowTopEdge } from '@/constants/Layout';
import { labelPage } from '@/lib/codes/printed';
import { useTargetsStore } from '@/lib/stores';

export default function PrintCodeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = Colors[useColorScheme()];
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();
  const code = useTargetsStore((state) => state.targets.find((each) => each.id === id));
  const label = useRef<Svg>(null);
  const isOpening = useRef(false);
  const [room, setRoom] = useState(0);
  if (!code) return null;

  // As sharp as the screen, which is about 250 dots per inch on half the width of a page. Asking for
  // a larger picture only adds white around the label.
  const picture = () =>
    new Promise<string>((resolve) =>
      // Android breaks it into lines
      label.current?.toDataURL((base64) => resolve(base64.replace(/\s/g, '')))
    );

  // The dialogs take a moment to open, and a second tap would ask for another one
  const once = async (problem: string, open: (png: string) => Promise<void>) => {
    if (isOpening.current) return;
    isOpening.current = true;
    try {
      await open(await picture());
    } catch (error) {
      console.error(error);
      Alert.alert(problem, 'Try again in a moment.');
    } finally {
      isOpening.current = false;
    }
  };
  const print = () =>
    once('It could not be printed', async (png) => {
      await Print.printAsync({ html: labelPage(png) }).catch((error) => {
        // Also when the dialog is closed without printing
        if (error.code !== 'ERR_PRINT_INCOMPLETE') throw error;
      });
    });
  const save = () =>
    once('The picture could not be saved', async (png) => {
      const file = new File(Paths.cache, 'alarming-code.png');
      await file.write(png, { encoding: 'base64' });
      await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png' });
    });

  // Side by side in a window that is wider than it is tall, like an open iPhone Duo, with the buttons
  // on the right, near its other ones
  const isWide = window.width > window.height;
  const width = (window.width - insets.right) / (isWide ? 2 : 1);
  const paddingTop =
    Platform.OS === 'ios' ? (insets.right > 0 ? belowTopEdge(insets.top) : headerHeight) : 0;
  const paddingBottom = insets.bottom + 12;

  const headline = (
    <Text
      accessibilityRole="header"
      style={[styles.headline, { color: colors.text }]}
      maxFontSizeMultiplier={1.2}
    >
      Ready to stick up
    </Text>
  );
  // Room for its corners, as it lies a little askew
  const height = Math.min(room - 48, ((width - 72) * LABEL.height) / LABEL.width, 440);
  const paper = (
    <View
      style={[styles.fill, styles.table]}
      onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}
    >
      {room > 0 && (
        <View style={styles.paper}>
          <CodeLabel ref={label} name={code.name} value={code.value} height={height} />
        </View>
      )}
    </View>
  );
  const actions = (
    <View style={styles.actions}>
      <OutlineButton title="Save as a picture" onPress={save} />
      <BigButton title="Print it" onPress={print} />
    </View>
  );

  return (
    <>
      <HeaderButton title="Done" onPress={() => router.back()} />
      <View
        style={[
          styles.fill,
          isWide && styles.wide,
          { backgroundColor: colors.background, paddingRight: insets.right },
        ]}
      >
        {isWide ? (
          <>
            {paper}
            <View style={{ width, paddingTop, paddingBottom }}>
              {headline}
              <View style={styles.fill} />
              {actions}
            </View>
          </>
        ) : (
          <View style={[styles.fill, { paddingTop, paddingBottom }]}>
            {headline}
            {paper}
            {actions}
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  wide: {
    flexDirection: 'row',
  },
  headline: {
    ...displayText(40),
    marginHorizontal: 24,
  },
  table: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  paper: {
    transform: [{ rotate: '-2deg' }],
    boxShadow: '0 8px 22px rgba(9, 42, 51, 0.22)',
  },
  actions: {
    gap: 12,
    paddingHorizontal: 24,
  },
});
