import * as Haptics from 'expo-haptics';
import { Stack, useIsFocused, useRouter } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BigButton } from '@/components/BigButton';
import { HeaderButton } from '@/components/HeaderButton';
import { LightStatusBar } from '@/components/LightStatusBar';
import { LightButton, ScanCamera } from '@/components/ScanCamera';
import { useCameraAccess } from '@/components/useCameraAccess';
import { WakeLayout } from '@/components/WakeLayout';
import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import Colors, { Scanner } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { kindOfScan } from '@/lib/codes/scanned';
import { useTargetsStore } from '@/lib/stores';
import { useNewCodeStore } from '@/lib/stores/newCode';

export default function ScanScreen() {
  const camera = useCameraAccess();

  if (camera.isOff) return <CameraIsOff allowTitle={camera.allowTitle} onAllow={camera.allow} />;
  return <Scan isAllowed={camera.isAllowed} />;
}

function Scan({ isAllowed }: { isAllowed: boolean }) {
  const router = useRouter();
  const { insets, window, isWide, width, paddingTop } = usePageLayout();
  const isFocused = useIsFocused();
  const isFirst = useNavigationState((state) => state.index) === 0;
  const [isLit, setIsLit] = useState(false);
  const [known, setKnown] = useState<string | null>(null);

  // The camera reports a code again and again for as long as it sees it
  const accepted = useRef(false);
  useEffect(() => {
    if (isFocused) accepted.current = false;
  }, [isFocused]);

  const onScan = (value: string, type: string) => {
    if (accepted.current) return;
    const same = useTargetsStore.getState().targets.find((code) => code.value === value);
    if (same) {
      setKnown(same.name);
      return;
    }
    accepted.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    useNewCodeStore.setState({ code: { type: kindOfScan(type), value } });
    router.push({ pathname: '/code/name', params: { from: 'scan' } });
  };

  const paddingBottom = insets.bottom + 16;
  const cameraSize = Math.min(342, width - 48, window.height * (isWide ? 0.7 : 0.42));

  const camera = (
    <ScanCamera size={cameraSize} isOn={isAllowed && isFocused} isLit={isLit} onScan={onScan} />
  );
  const headline = (
    <Text accessibilityRole="header" style={styles.headline} maxFontSizeMultiplier={1.2}>
      Point at its code
    </Text>
  );
  const hint = (
    <Text
      style={[styles.hint, isWide && styles.hintBeside]}
      maxFontSizeMultiplier={2}
      accessibilityLiveRegion="polite"
    >
      {known
        ? `You have this one already. It’s called ${known}.`
        : 'Any barcode or QR code will do. Pick something that stays where it is.'}
    </Text>
  );
  const light = (
    <View style={styles.light}>
      <LightButton isLit={isLit} onChange={setIsLit} />
    </View>
  );

  return (
    <View style={[styles.screen, isWide && styles.wide, { paddingRight: insets.right }]}>
      <Stack.Screen
        options={{
          headerTintColor: Scanner.text,
          // In the column of an iPhone Duo iOS asks this page, and otherwise the tabs below it
          ...(Platform.OS === 'ios'
            ? { statusBarStyle: 'light' }
            : { headerStyle: { backgroundColor: Scanner.background } }),
        }}
      />
      {isFocused && <LightStatusBar />}
      {/* Without the page before it, such as from a link, iOS shows no way back */}
      {Platform.OS === 'ios' && isFirst && (
        <HeaderButton title="Cancel" onPress={() => router.back()} />
      )}
      {isWide ? (
        <>
          <View style={styles.wideCamera}>{camera}</View>
          <View style={[styles.fill, { paddingTop, paddingBottom }]}>
            <View style={styles.wideText}>
              {headline}
              {hint}
            </View>
            {light}
          </View>
        </>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.stacked, { paddingTop, paddingBottom }]}
          contentInsetAdjustmentBehavior="never"
          alwaysBounceVertical={false}
        >
          {headline}
          {camera}
          {hint}
          <View style={styles.fill} />
          {light}
        </ScrollView>
      )}
    </View>
  );
}

function CameraIsOff({ allowTitle, onAllow }: { allowTitle: string; onAllow: () => void }) {
  const { wake } = Colors[useColorScheme()];

  return (
    <>
      <Stack.Screen
        options={{
          headerTintColor: wake.text,
          ...(Platform.OS === 'ios'
            ? { statusBarStyle: 'auto' }
            : { headerStyle: { backgroundColor: wake.check } }),
        }}
      />
      <WakeLayout
        background={wake.check}
        mood="oneEyeOpen"
        clock={{ ofWidth: 1.08, ofHeight: 0.5 }}
        text={() => (
          <View style={styles.off}>
            <Text
              accessibilityRole="header"
              style={[styles.offHeadline, { color: wake.text }]}
              maxFontSizeMultiplier={1.2}
            >
              The camera is off
            </Text>
            <Text style={[styles.offText, { color: wake.text }]}>
              Alarming isn’t allowed to use it, so it can’t read a code.
            </Text>
          </View>
        )}
        actions={<BigButton title={allowTitle} onPress={onAllow} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Scanner.background,
  },
  wide: {
    flexDirection: 'row',
  },
  fill: {
    flex: 1,
  },
  stacked: {
    flexGrow: 1,
  },
  wideCamera: {
    flex: 1,
    justifyContent: 'center',
  },
  wideText: {
    flex: 1,
    justifyContent: 'center',
  },
  headline: {
    ...displayText(44),
    color: Scanner.text,
    marginHorizontal: 24,
    marginBottom: 20,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    color: Scanner.text,
    textAlign: 'center',
    marginVertical: 24,
    marginHorizontal: 36,
  },
  hintBeside: {
    textAlign: 'left',
    marginVertical: 0,
    marginHorizontal: 24,
  },
  light: {
    alignItems: 'center',
  },
  off: {
    paddingHorizontal: 24,
  },
  offHeadline: {
    ...displayText(44),
  },
  offText: {
    fontFamily: Fonts.regular,
    fontSize: 20,
    marginTop: 12,
  },
});
