import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import Colors, { Brand } from '@/constants/Colors';
import { displayText } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface HeadlineInputProps extends TextInputProps {
  /** Of the letters */
  size: number;
}

/** A name typed as a headline, on the red line that shows it can be changed. */
export function HeadlineInput({ size, style, ...props }: HeadlineInputProps) {
  const colors = Colors[useColorScheme()];

  return (
    <View style={styles.line}>
      <TextInput
        style={[displayText(size), styles.name, { color: colors.text }, style]}
        placeholderTextColor={colors.unfilled}
        autoCapitalize="sentences"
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
    // iOS puts the text of an input too low in a line of its own height
    lineHeight: undefined,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
});
