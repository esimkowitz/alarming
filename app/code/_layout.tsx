import { Stack } from 'expo-router';

import { PageLayer } from '@/components/PageLayer';
import { useHeaderOptions } from '@/components/useHeaderOptions';

export default function CodeLayout() {
  return (
    <PageLayer name="code">
      <Stack screenOptions={useHeaderOptions()} />
    </PageLayer>
  );
}
