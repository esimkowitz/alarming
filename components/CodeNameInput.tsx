import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import Colors, { Brand } from '@/constants/Colors';
import { displayText } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

/** The name of a code, as large as it will be when someone is sent to find it. */
export function CodeNameInput(props: TextInputProps) {
  const colors = Colors[useColorScheme()];

  return (
    <View style={styles.line}>
      <TextInput
        style={[styles.name, { color: colors.text }]}
        placeholder="Kettle"
        placeholderTextColor={colors.unfilled}
        // Has to fit on the label and in "Go and find the …"
        maxLength={24}
        autoCapitalize="sentences"
        autoCorrect={false}
        returnKeyType="done"
        accessibilityLabel="Name"
        maxFontSizeMultiplier={1.2}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    borderBottomWidth: 6,
    borderBottomColor: Brand.red,
  },
  name: {
    ...displayText(40),
    // iOS puts the text of an input too low in a line of its own height
    lineHeight: undefined,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
});
