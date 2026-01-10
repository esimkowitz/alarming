import { StyleSheet, View, Text } from 'react-native';

export default function TargetsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Scan Targets</Text>
      <Text style={styles.subtitle}>No QR codes or NFC tags saved</Text>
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
