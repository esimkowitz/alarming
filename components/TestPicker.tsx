import { Host, Picker } from '@expo/ui/swift-ui';
import { View, Text, useColorScheme } from 'react-native';

const OPTIONS = ['5 minutes', '10 minutes', '15 minutes'];

export function TestPicker() {
  const colorScheme = useColorScheme() ?? 'light';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
      }}
    >
      <Text style={{ fontSize: 17 }}>Imported component</Text>
      <Host matchContents colorScheme={colorScheme}>
        <Picker
          options={OPTIONS}
          selectedIndex={2}
          onOptionSelected={(e) => console.log(e)}
          variant="menu"
        />
      </Host>
    </View>
  );
}
