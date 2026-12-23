import { Stack } from 'expo-router';

import { useHeaderOptions } from '@/components/useHeaderOptions';

export default function CodeLayout() {
  return <Stack screenOptions={useHeaderOptions()} />;
}
