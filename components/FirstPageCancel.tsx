import { useRouter } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import { Platform } from 'react-native';

import { HeaderButton } from './HeaderButton';

/**
 * Cancel on iPhone for a page with none before it, such as one opened from a link or to add a tag
 * for an alarm, where iOS shows no way back.
 */
export function FirstPageCancel() {
  const router = useRouter();
  const isFirst = useNavigationState((state) => state.index) === 0;

  if (Platform.OS !== 'ios' || !isFirst) return null;
  return <HeaderButton title="Cancel" onPress={() => router.back()} />;
}
