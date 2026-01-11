import { StyleSheet, View, Text, Platform, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { AlarmListItem } from '@/components/AlarmListItem';

// FAB positioning per Material Design 3 guidelines
const FAB_MARGIN = 16;
// TODO: Replace with dynamic measurement when expo-router supports it
// https://docs.expo.dev/router/advanced/native-tabs/#cannot-measure-the-tab-bar-height
const TAB_BAR_HEIGHT = 80;

export default function AlarmsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const { alarms, toggleAlarm, deleteAlarm } = useAlarmsStore();

  // Position FAB above the tab bar
  // insets.bottom doesn't include tab bar, so we add it manually
  const fabBottom = insets.bottom + TAB_BAR_HEIGHT + FAB_MARGIN;

  const sortedAlarms = [...alarms].sort(
    (a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)
  );

  if (alarms.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.emptyState}>
          <MaterialIcons name="alarm" size={64} color={colors.secondaryText} />
          <Text style={[styles.title, { color: colors.text }]}>No alarms yet</Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            Tap + to create your first alarm
          </Text>
        </View>
        {Platform.OS === 'android' && (
          <Pressable
            style={[styles.fab, { bottom: fabBottom }]}
            onPress={() => router.push('/alarm/new')}
            accessibilityLabel="Add alarm"
            accessibilityRole="button"
          >
            <MaterialIcons name="add" size={24} color="#fff" />
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlashList
        data={sortedAlarms}
        renderItem={({ item }) => (
          <AlarmListItem
            alarm={item}
            onToggle={toggleAlarm}
            onPress={(id) => router.push(`/alarm/${id}`)}
            onDelete={deleteAlarm}
          />
        )}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.separator }]} />
        )}
      />
      {Platform.OS === 'android' && (
        <Pressable
          style={[styles.fab, { bottom: fabBottom }]}
          onPress={() => router.push('/alarm/new')}
          accessibilityLabel="Add alarm"
          accessibilityRole="button"
        >
          <MaterialIcons name="add" size={24} color="#fff" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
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
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2f95dc',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
});
