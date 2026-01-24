import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';
import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable } from 'react-native';

const isIOS26 = Platform.OS === 'ios' && isIOS26OrLater();

export default function AlarmsLayout() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  const handleAdd = () => router.push('/alarm/new');

  // iOS 26: Use native SF Symbol button with Liquid Glass effect
  const ios26HeaderRight = {
    unstable_headerRightItems: () => [
      {
        type: 'button' as const,
        label: 'Add',
        icon: { type: 'sfSymbol' as const, name: 'plus' as const },
        onPress: handleAdd,
      },
    ],
  };

  // Older iOS: Use custom Pressable with SymbolView
  const legacyHeaderRight = {
    headerRight: () => (
      <Pressable
        onPress={handleAdd}
        style={{ width: 36, height: 36, justifyContent: 'center', alignItems: 'center' }}
      >
        <SymbolView name="plus" size={24} tintColor={colors.tint} />
      </Pressable>
    ),
  };

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Alarms',
          headerLargeTitle: true,
          headerTransparent: Platform.OS === 'ios',
          headerBlurEffect: isIOS26 ? undefined : 'regular',
          headerLargeTitleShadowVisible: false,
          headerTitleStyle: { fontSize: 20 },
          ...(Platform.OS === 'ios' ? (isIOS26 ? ios26HeaderRight : legacyHeaderRight) : {}),
        }}
      />
    </Stack>
  );
}
