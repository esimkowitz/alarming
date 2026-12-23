import { ScrollView, StyleSheet, Text } from 'react-native';

import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { useColorScheme } from './useColorScheme';

interface ComingSoonProps {
  title: string;
  description: string;
}

/** Stands in for a tab that is not built yet. */
export function ComingSoon({ title, description }: ComingSoonProps) {
  const colors = Colors[useColorScheme()];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.secondaryText }]}>{description}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    ...displayText(28),
    textAlign: 'center',
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 8,
    textAlign: 'center',
  },
});
