/**
 * Testing @expo/ui Host layout bug and potential workarounds
 *
 * BUG: When text inputs and Host/Picker are siblings in the same ScrollView,
 * the Host component has scroll sync issues (detaches momentarily during scroll).
 *
 * Testing: Fixed dimensions on Host instead of matchContents
 *
 * Environment:
 * - @expo/ui: 0.2.0-beta.9
 * - Expo SDK: 54
 * - React Native: 0.81
 * - iOS 18+
 */

import { Host, Picker } from '@expo/ui/swift-ui';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View, useColorScheme } from 'react-native';

const OPTIONS = ['Option 1', 'Option 2', 'Option 3'];

export default function ExpoUIBugDemo() {
  const colorScheme = useColorScheme() ?? 'light';
  const [text, setText] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showPicker, setShowPicker] = useState(false);

  // Delay render to fix initial position
  useEffect(() => {
    const timer = setTimeout(() => setShowPicker(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingTop: 100 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>
        @expo/ui Host Layout Test
      </Text>

      <Text style={{ fontSize: 14, color: '#666', marginBottom: 16 }}>
        Testing: Fixed width on Host (no matchContents) + delayed render
      </Text>

      {/* TextInput */}
      <TextInput
        style={{ padding: 16, fontSize: 17, borderWidth: 1, borderColor: '#ccc', borderRadius: 8 }}
        value={text}
        onChangeText={setText}
        placeholder="Type something..."
      />

      <View style={{ height: 16 }} />

      {/* Host/Picker with fixed width instead of matchContents */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 17 }}>Select option:</Text>
        {showPicker ? (
          <Host style={{ width: 120, height: 34 }} colorScheme={colorScheme}>
            <Picker
              options={OPTIONS}
              selectedIndex={selectedIndex}
              onOptionSelected={(e) => setSelectedIndex(e.nativeEvent.index)}
              variant="menu"
            />
          </Host>
        ) : (
          <View style={{ width: 120, height: 34 }} />
        )}
      </View>

      <View style={{ height: 16 }} />

      <Text style={{ fontSize: 14, color: '#666' }}>
        Testing if fixed dimensions on Host fixes the scroll detachment issue.
      </Text>
    </ScrollView>
  );
}
