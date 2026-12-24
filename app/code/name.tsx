import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { CodeNameInput } from '@/components/CodeNameInput';
import { HeaderButton } from '@/components/HeaderButton';
import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import Colors from '@/constants/Colors';
import { displayText, Fonts } from '@/constants/Fonts';
import { useTargetsStore } from '@/lib/stores';
import { useNewCodeStore } from '@/lib/stores/newCode';

const HEADLINES = {
  scan: 'What did you scan?',
  print: 'Where will it go?',
  tag: 'Where’s the tag?',
};

export default function NameCodeScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { from } = useLocalSearchParams<{ from: 'scan' | 'print' | 'tag' }>();
  const isFirst = useNavigationState((state) => state.index) === 0;
  const colors = Colors[useColorScheme()];
  const { insets, paddingTop } = usePageLayout();
  const [code] = useState(() => useNewCodeStore.getState().code);
  const createTarget = useTargetsStore((state) => state.createTarget);
  const [name, setName] = useState('');

  const save = () => {
    if (!code || !name.trim()) return;
    const { id } = createTarget(name, code.type, code.value);
    useNewCodeStore.setState({ addedId: id });
    if (from === 'print') {
      // In place of all the screens before it, as the code exists now
      router.dismissAll();
      router.replace({ pathname: '/code/print', params: { id } });
    } else {
      // Closes all the screens for adding a code, back to the list of codes or to an alarm
      navigation.getParent()?.goBack();
    }
  };

  return (
    <>
      {/* A tag for an alarm comes straight here, and then iOS shows no way back */}
      {Platform.OS === 'ios' && isFirst && (
        <HeaderButton title="Cancel" onPress={() => router.back()} />
      )}
      <HeaderButton title="Save" onPress={save} disabled={!name.trim()} />
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{
          paddingTop,
          paddingBottom: 24,
          paddingLeft: 24,
          paddingRight: insets.right + 24,
        }}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
      >
        <Text
          accessibilityRole="header"
          style={[styles.headline, { color: colors.text }]}
          maxFontSizeMultiplier={1.2}
        >
          {HEADLINES[from]}
        </Text>
        <CodeNameInput autoFocus value={name} onChangeText={setName} onSubmitEditing={save} />
        <Text style={[styles.words, { color: colors.text }]}>
          You’ll be sent to find it, so use a name you’ll know half asleep.
        </Text>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  headline: {
    ...displayText(36),
    marginBottom: 16,
  },
  words: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 12,
  },
});
