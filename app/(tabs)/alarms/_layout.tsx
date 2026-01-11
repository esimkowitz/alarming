import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { isIOS26OrLater } from '@/lib/ios';
import { Stack, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable } from 'react-native';

export default function AlarmsLayout() {
  const router = useRouter();
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];

  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Alarms',
          headerLargeTitle: true,
          headerTransparent: Platform.OS === 'ios',
          headerBlurEffect: isIOS26OrLater() ? undefined : 'regular',
          headerLargeTitleShadowVisible: false,
          headerRight:
            Platform.OS === 'ios'
              ? () => (
                  <Pressable
                    onPress={() => router.push('/alarm/new')}
                    style={{ width: 36, height: 36, justifyContent: 'center', alignItems: 'center' }}
                  >
                    <SymbolView name="plus" size={24} tintColor={colors.tint} />
                  </Pressable>
                )
              : undefined,
        }}
      />
    </Stack>
  );
}
