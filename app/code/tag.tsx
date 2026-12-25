import { unlockPhone } from 'expo-alarm';
import * as Haptics from 'expo-haptics';
import { useIsFocused, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import NfcManager from 'react-native-nfc-manager';

import { BigButton } from '@/components/BigButton';
import { TagWaves } from '@/components/TagWaves';
import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import { useTagReader } from '@/components/useTagReader';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { problemWithNewTag } from '@/lib/codes/tags';
import { useTargetsStore } from '@/lib/stores';
import { useNewCodeStore } from '@/lib/stores/newCode';

/** Android only: reads a new tag, then asks for its name. iOS has a sheet for this (`useAddTag`). */
export default function NewTagScreen() {
  const router = useRouter();
  const colors = Colors[useColorScheme()];
  const { insets, window, isWide, width, paddingTop } = usePageLayout();
  const [problem, setProblem] = useState<string | null>(null);

  const state = useTagReader(useIsFocused(), (value) => {
    const found = problemWithNewTag(value, useTargetsStore.getState().targets);
    setProblem(found);
    if (!value || found) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(console.error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(console.error);
    useNewCodeStore.setState({ code: { type: 'nfc', value } });
    // In place of this page, as going back should not read another one
    router.replace({ pathname: '/code/name', params: { from: 'tag' } });
  });

  const advice = {
    missing: 'This phone can’t read tags. Use a code instead, which only needs the camera.',
    locked: 'A locked phone can’t read tags, so unlock it first.',
    off: 'NFC is off, so your phone can’t read tags yet.',
    reading: 'Any NFC sticker or card will do. Put it somewhere it can stay.',
  };
  const words = (
    <View>
      <Text
        accessibilityRole="header"
        style={[styles.headline, { color: colors.text }]}
        maxFontSizeMultiplier={1.2}
      >
        Hold the back of your phone to the tag
      </Text>
      <Text style={[styles.advice, { color: colors.text }]} accessibilityLiveRegion="polite">
        {(state === 'reading' && problem) || advice[state ?? 'reading']}
      </Text>
    </View>
  );
  const picture = (
    <View style={styles.picture}>
      <TagWaves width={Math.min(300, width - 96, window.height * (isWide ? 0.6 : 0.34))} />
    </View>
  );
  const action = (
    <>
      {state === 'off' && (
        <BigButton
          title="Turn on NFC"
          onPress={() => void NfcManager.goToNfcSetting().catch(console.error)}
        />
      )}
      {state === 'locked' && (
        <BigButton
          title="Unlock the phone"
          onPress={() => void unlockPhone().catch(console.error)}
        />
      )}
    </>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.page,
        isWide && styles.wide,
        { paddingTop, paddingBottom: insets.bottom + 16, paddingRight: insets.right + 24 },
      ]}
      contentInsetAdjustmentBehavior="never"
    >
      {isWide ? (
        <>
          <View style={styles.half}>{picture}</View>
          <View style={styles.half}>
            {words}
            <View style={styles.beside}>{action}</View>
          </View>
        </>
      ) : (
        <>
          {words}
          <View style={styles.middle}>{picture}</View>
          {action}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    paddingLeft: 24,
  },
  wide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  half: {
    flex: 1,
  },
  beside: {
    marginTop: 24,
  },
  headline: {
    ...displayText(36),
    marginBottom: 12,
  },
  advice: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    // As high as two lines, so that nothing moves when it changes
    minHeight: 46,
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 24,
  },
  picture: {
    alignItems: 'center',
  },
});
