import { Stack } from 'expo-router';

import { useHeaderOptions } from '@/components/useHeaderOptions';

export default function AlarmLayout() {
  return <Stack screenOptions={useHeaderOptions()} />;
}
