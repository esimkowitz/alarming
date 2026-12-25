import { useSegments } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

interface PageLayerProps {
  /** The first part of its routes */
  name: '(tabs)' | 'alarm' | 'code' | 'welcome';
  children: ReactNode;
}

/** Pages that others can cover. VoiceOver must not read them meanwhile, as they stay on the screen. */
export function PageLayer({ name, children }: PageLayerProps) {
  const isCovered = useSegments()[0] !== name;

  return (
    <View
      style={styles.layer}
      accessibilityElementsHidden={isCovered}
      importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    flex: 1,
  },
});
