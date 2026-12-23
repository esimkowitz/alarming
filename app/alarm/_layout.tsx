import { Stack } from 'expo-router';

import { PageLayer } from '@/components/PageLayer';
import { useHeaderOptions } from '@/components/useHeaderOptions';

export default function AlarmLayout() {
  return (
    <PageLayer name="alarm">
      <Stack screenOptions={useHeaderOptions()} />
    </PageLayer>
  );
}
