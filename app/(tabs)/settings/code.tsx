import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';

import { CodeNameInput } from '@/components/CodeNameInput';
import { DeleteRow } from '@/components/DeleteRow';
import { SettingRow } from '@/components/SettingRow';
import { useColorScheme } from '@/components/useColorScheme';
import { usePageLayout } from '@/components/usePageLayout';
import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { alarmsUsing, kindOf } from '@/lib/codes/describe';
import { isPrinted } from '@/lib/codes/printed';
import { useAlarmsStore, useTargetsStore } from '@/lib/stores';
import { joinNames } from '@/lib/utils/text';

/** One code: its name, which can be changed here, and what it is for. */
export default function CodeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = Colors[useColorScheme()];
  const { insets, paddingTop } = usePageLayout();
  const renameTarget = useTargetsStore((state) => state.renameTarget);
  const deleteTarget = useTargetsStore((state) => state.deleteTarget);
  const alarms = useAlarmsStore((state) => state.alarms);

  // Kept, so that the page does not go blank while it closes after deleting
  const [code] = useState(() => useTargetsStore.getState().targets.find((each) => each.id === id));
  const savedName = useTargetsStore((state) => state.targets.find((each) => each.id === id))?.name;
  const [name, setName] = useState(code?.name ?? '');

  // Once it is typed, not after every letter, or clearing it would leave its first letter as the name
  const latest = useRef(name);
  const save = useCallback(() => {
    if (latest.current.trim()) renameTarget(id, latest.current);
  }, [id, renameTarget]);
  // Going back while typing ends it too
  useEffect(() => save, [save]);
  if (!code) return null;

  const users = joinNames(alarmsUsing(code, alarms).map(({ label }) => label));

  const type = (text: string) => {
    latest.current = text;
    setName(text);
  };
  const confirmDelete = () =>
    Alert.alert(`Delete ${savedName ?? 'it'}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTarget(id);
          router.back();
        },
      },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop,
        paddingBottom: insets.bottom + 24,
        paddingLeft: 24,
        paddingRight: insets.right + 24,
      }}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
    >
      <CodeNameInput
        value={name}
        onChangeText={type}
        onEndEditing={() => {
          if (!name.trim()) type(savedName ?? '');
          save();
        }}
        placeholder={savedName}
      />
      <Text style={[styles.words, { color: colors.text }]}>
        That’s what you’ll be sent to find.
      </Text>
      <SettingRow label="Kind" value={kindOf(code)} />
      <SettingRow label="Used by" value={users || 'No alarm'} />
      {isPrinted(code.value) && (
        <SettingRow
          label="Print it again"
          value=""
          opens="screen"
          onPress={() => {
            save();
            router.push({ pathname: '/code/print', params: { id } });
          }}
        />
      )}
      {users ? (
        <Text style={[styles.words, styles.needed, { color: colors.text }]}>
          You can delete it once no alarm needs it.
        </Text>
      ) : (
        <DeleteRow title="Delete" onPress={confirmDelete} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  words: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    marginTop: 12,
    marginBottom: 24,
  },
  needed: {
    marginTop: 20,
  },
});
