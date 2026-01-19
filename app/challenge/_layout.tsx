import { useCallback } from 'react';
import { StyleSheet, View, Pressable, Text, Alert, Platform } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { stopAlarmSound as stopJsAlarmSound } from '@/lib/audio/player';
import { dismissAlarm } from '@/lib/scheduling';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import * as ExpoAlarm from 'expo-alarm';

export default function ChallengeLayout() {
  const router = useRouter();
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const { dismiss: storeDismiss } = useActiveAlarmStore();

  const handleEmergencyDismiss = useCallback(async () => {
    Alert.alert(
      'Skip Challenge?',
      'Are you sure you want to dismiss the alarm without completing the challenge?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Dismiss Alarm',
          style: 'destructive',
          onPress: async () => {
            // Stop audio on both platforms
            stopJsAlarmSound();
            ExpoAlarm.stopAlarmSound(); // Stop native AVFoundation audio

            // On Android, also stop the native service
            if (Platform.OS === 'android' && alarmId) {
              try {
                await ExpoAlarm.dismissAlarm(alarmId);
              } catch (e) {
                // Ignore errors - service may already be stopped
              }
            }

            // Dismiss in scheduling system
            if (alarmId) {
              await dismissAlarm(alarmId);
            }

            // Update store
            storeDismiss();

            // Navigate home
            if (router.canGoBack()) {
              router.dismissAll();
            }
            router.replace('/');
          },
        },
      ]
    );
  }, [alarmId, storeDismiss, router]);

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: '#000' },
          headerTintColor: '#fff',
          headerRight: () => (
            <Pressable onPress={handleEmergencyDismiss} style={styles.dismissButton}>
              <Text style={styles.dismissText}>Skip</Text>
            </Pressable>
          ),
        }}
      >
        <Stack.Screen name="stop" options={{ title: 'Alarm Paused', headerShown: false }} />
        <Stack.Screen name="math" options={{ title: 'Math Challenge' }} />
        <Stack.Screen name="memory" options={{ title: 'Memory Challenge' }} />
        <Stack.Screen name="qr" options={{ title: 'Scan QR Code' }} />
        <Stack.Screen name="nfc" options={{ title: 'Tap NFC Tag' }} />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  dismissButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  dismissText: {
    color: '#ff3b30',
    fontSize: 16,
    fontWeight: '600',
  },
});
