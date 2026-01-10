import { StyleSheet, View, Text } from 'react-native';

export default function AlarmsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alarms</Text>
      <Text style={styles.subtitle}>No alarms yet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
});
