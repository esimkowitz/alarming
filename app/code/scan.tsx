import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';
import { useHeaderHeight, useIsFocused, useNavigationState } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigButton } from '@/components/BigButton';
import { HeaderButton } from '@/components/HeaderButton';
import { LightStatusBar } from '@/components/LightStatusBar';
import { WakeLayout } from '@/components/WakeLayout';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Brand, Scanner } from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { belowTopEdge, isWideWindow } from '@/constants/Layout';
import { kindOfScan, SCANNABLE } from '@/lib/codes/scanned';
import { useTargetsStore } from '@/lib/stores';
import { useNewCodeStore } from '@/lib/stores/newCode';

const RING = 16;

export default function ScanScreen() {
  const [permission, requestPermission, getPermission] = useCameraPermissions();

  // Asked for at once, as scanning is what the button before this was for
  const isUnasked = permission?.status === 'undetermined';
  useEffect(() => {
    if (isUnasked) requestPermission();
  }, [isUnasked, requestPermission]);

  // It can be allowed in Settings, and Android keeps the app open meanwhile
  useEffect(() => {
    const changed = AppState.addEventListener('change', (state) => {
      if (state === 'active') getPermission();
    });
    return () => changed.remove();
  }, [getPermission]);

  if (!permission || permission.granted || isUnasked) {
    return <Scan isAllowed={permission?.granted ?? false} />;
  }
  return (
    <CameraIsOff
      canAsk={permission.canAskAgain}
      onAllow={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
    />
  );
}

function Scan({ isAllowed }: { isAllowed: boolean }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const window = useWindowDimensions();
  const isFocused = useIsFocused();
  const isFirst = useNavigationState((state) => state.index) === 0;
  const [isLit, setIsLit] = useState(false);
  const [known, setKnown] = useState<string | null>(null);

  // The camera reports a code again and again for as long as it sees it
  const accepted = useRef(false);
  useEffect(() => {
    if (isFocused) accepted.current = false;
  }, [isFocused]);

  const onScan = (type: string, value: string) => {
    if (accepted.current || !value) return;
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

  const isWide = isWideWindow(window);
  const width = (window.width - insets.right) / (isWide ? 2 : 1);
  const paddingTop =
    Platform.OS === 'ios' ? (insets.right > 0 ? belowTopEdge(insets.top) : headerHeight) : 0;
  const paddingBottom = insets.bottom + 16;
  const cameraSize = Math.min(342, width - 48, window.height * (isWide ? 0.7 : 0.42));

  const camera = (
    <View
      style={[
        styles.camera,
        { width: cameraSize, height: cameraSize, borderRadius: cameraSize / 2 },
      ]}
      accessible
      accessibilityLabel="Camera"
    >
      {isAllowed && isFocused && (
        <CameraView
          style={styles.fill}
          enableTorch={isLit}
          barcodeScannerSettings={{ barcodeTypes: [...SCANNABLE] }}
          onBarcodeScanned={({ type, data }) => onScan(type, data)}
        />
      )}
    </View>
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
    <Pressable
      style={({ pressed }) => [styles.light, pressed && styles.pressed]}
      onPress={() => setIsLit(!isLit)}
      accessibilityRole="button"
    >
      <Text style={styles.lightText} maxFontSizeMultiplier={1.4}>
        {isLit ? 'Turn off the light' : 'Turn on the light'}
      </Text>
    </Pressable>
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

function CameraIsOff({ canAsk, onAllow }: { canAsk: boolean; onAllow: () => void }) {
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
        actions={
          <BigButton title={canAsk ? 'Allow the camera' : 'Open Settings'} onPress={onAllow} />
        }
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
  camera: {
    alignSelf: 'center',
    overflow: 'hidden',
    backgroundColor: Scanner.camera,
    borderWidth: RING,
    borderColor: Brand.red,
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
    // As wide with either text
    minWidth: 190,
    minHeight: 56,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    paddingHorizontal: 24,
    backgroundColor: Brand.gold,
  },
  lightText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Brand.ink,
  },
  pressed: {
    opacity: 0.7,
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
