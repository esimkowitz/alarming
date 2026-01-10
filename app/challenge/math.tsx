import { StyleSheet, View, Text } from 'react-native';

export default function MathChallengeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Math Challenge</Text>
      <Text style={styles.subtitle}>Solve the problems to dismiss</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    marginTop: 8,
  },
});
