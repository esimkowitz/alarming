import { Stack } from 'expo-router';

/** Challenges have no header, so there is no way back: they must be completed. */
export default function ChallengeLayout() {
  return <Stack screenOptions={{ headerShown: false, gestureEnabled: false }} />;
}
