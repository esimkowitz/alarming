import { useRouter } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { StyleSheet, View } from 'react-native';

import { BigButton } from '@/components/BigButton';
import { ChoiceList } from '@/components/ChoiceList';
import { CodeIcon } from '@/components/CodeIcon';
import { useHeaderSizes } from '@/components/CollapsingHeader';
import { HeaderButton } from '@/components/HeaderButton';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { describeCode } from '@/lib/codes/describe';
import { useAlarmsStore, useTargetsStore } from '@/lib/stores';

export default function CodesScreen() {
  const router = useRouter();
  const { codes: rowColors } = Colors[useColorScheme()];
  const codes = useTargetsStore((state) => state.targets);
  const alarms = useAlarmsStore((state) => state.alarms);
  const isEmpty = codes.length === 0;
  const add = () => router.push('/code/new');
  const headerHeight = useHeaderHeight();
  const sizes = useHeaderSizes({ headerHeight, titleSize: 36, hasButton: !isEmpty });

  return (
    <>
      {!isEmpty && <HeaderButton title="Add" onPress={add} />}
      <ChoiceList
        isLarge
        collapsing={{ sizes, accessory: 'magnifier', hasButton: !isEmpty }}
        headline="Codes and tags"
        intro="Put them somewhere you have to stand up to reach."
        hint={isEmpty ? undefined : 'You can’t delete one while an alarm needs it.'}
        choices={codes.map((code, index) => ({
          key: code.id,
          icon: (color) => <CodeIcon type={code.type} size={40} color={color} />,
          title: code.name,
          description: describeCode(code, alarms),
          colors: rowColors[index % rowColors.length],
          onPress: () => router.push({ pathname: '/settings/code', params: { id: code.id } }),
        }))}
      >
        {isEmpty && (
          <View style={styles.add}>
            <BigButton title="Add your first" onPress={add} />
          </View>
        )}
      </ChoiceList>
    </>
  );
}

const styles = StyleSheet.create({
  add: {
    marginHorizontal: 24,
  },
});
