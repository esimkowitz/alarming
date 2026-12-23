import { useMemo, useCallback } from 'react';
import { StyleSheet, View, Text, FlatList, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { AlarmListItem } from '@/components/AlarmListItem';
import { FAB } from '@/components/FAB';

// FAB positioning per Material Design 3 guidelines
const FAB_MARGIN = 16;

export default function AlarmsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  // Use granular selectors to avoid re-renders when unrelated state changes
  const alarms = useAlarmsStore((state) => state.alarms);
  const toggleAlarm = useAlarmsStore((state) => state.toggleAlarm);
  const deleteAlarm = useAlarmsStore((state) => state.deleteAlarm);

  // Memoize sorted list to avoid O(n log n) sorting on every render
  const sortedAlarms = useMemo(
    () => [...alarms].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)),
    [alarms]
  );

  // Memoize callbacks to prevent AlarmListItem re-renders
  const handlePress = useCallback((id: string) => router.push(`/alarm/${id}`), [router]);

  if (alarms.length === 0) {
    return (
      <>
        <ScrollView
          style={{ backgroundColor: colors.background }}
          contentContainerStyle={styles.emptyState}
          contentInsetAdjustmentBehavior="automatic"
        >
          <MaterialIcons name="alarm" size={64} color={colors.secondaryText} />
          <Text style={[styles.title, { color: colors.text }]}>No alarms yet</Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Tap + to create your first alarm
          </Text>
        </ScrollView>
        <FAB
          icon="plus"
          style={styles.fab}
          onPress={() => router.push('/alarm/new')}
          accessibilityLabel="Add alarm"
        />
      </>
    );
  }

  return (
    <>
      <FlatList
        data={sortedAlarms}
        renderItem={({ item }) => (
          <AlarmListItem
            alarm={item}
            onToggle={toggleAlarm}
            onPress={handlePress}
            onDelete={deleteAlarm}
          />
        )}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.separator }]} />
        )}
      />
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => router.push('/alarm/new')}
        accessibilityLabel="Add alarm"
      />
    </>
  );
}

const styles = StyleSheet.create({
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 16,
  },
  fab: {
    position: 'absolute',
    right: FAB_MARGIN,
    bottom: FAB_MARGIN,
  },
});
