import { CameraView } from 'expo-camera';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, Scanner } from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { SCANNABLE } from '@/lib/codes/scanned';

const RING = 16;

interface ScanCameraProps {
  size: number;
  /** Shows an empty circle otherwise */
  isOn: boolean;
  isLit: boolean;
  /** Again and again, for as long as it sees a code */
  onScan: (value: string, type: string) => void;
}

/** The round camera on the dark scanning screens. */
export function ScanCamera({ size, isOn, isLit, onScan }: ScanCameraProps) {
  return (
    <View
      style={[styles.camera, { width: size, height: size, borderRadius: size / 2 }]}
      accessible
      accessibilityLabel="Camera"
    >
      {isOn && (
        <CameraView
          style={styles.fill}
          enableTorch={isLit}
          barcodeScannerSettings={{ barcodeTypes: [...SCANNABLE] }}
          onBarcodeScanned={({ type, data }) => {
            if (data) onScan(data, type);
          }}
        />
      )}
    </View>
  );
}

interface LightButtonProps {
  isLit: boolean;
  onChange: (isLit: boolean) => void;
}

/** For codes in dark rooms */
export function LightButton({ isLit, onChange }: LightButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.light, pressed && styles.pressed]}
      onPress={() => onChange(!isLit)}
      accessibilityRole="button"
    >
      <Text style={styles.lightText} maxFontSizeMultiplier={1.4}>
        {isLit ? 'Turn off the light' : 'Turn on the light'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  camera: {
    alignSelf: 'center',
    overflow: 'hidden',
    backgroundColor: Scanner.camera,
    borderWidth: RING,
    borderColor: Brand.red,
  },
  light: {
    // As wide with either text
    minWidth: 190,
    minHeight: 56,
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
});
