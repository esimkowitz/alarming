import { useLocalSearchParams, useRouter } from 'expo-router';

import { ChoiceList } from '@/components/ChoiceList';
import { CodeIcon } from '@/components/CodeIcon';
import { HeaderButton } from '@/components/HeaderButton';
import { useAddTag } from '@/components/useAddTag';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { newPrintedValue } from '@/lib/codes/printed';
import { canReadTags } from '@/lib/codes/readTag';
import { useNewCodeStore } from '@/lib/stores/newCode';

export default function NewCodeScreen() {
  const router = useRouter();
  // A challenge that scans has no use for a tag
  const { purpose } = useLocalSearchParams<{ purpose?: 'scan' }>();
  const addTag = useAddTag();
  const { codes: rowColors } = Colors[useColorScheme()];

  return (
    <>
      <HeaderButton title="Cancel" onPress={() => router.back()} />
      <ChoiceList
        isLarge
        headline="What will you go and find?"
        hint="Next, give it a name, like Kettle. That’s what you’ll be sent to find."
        choices={[
          {
            key: 'own',
            icon: (color) => <CodeIcon type="barcode" size={40} color={color} />,
            title: 'Something I own',
            description: 'Any barcode or QR code in the house',
            colors: rowColors[0],
            onPress: () => router.push('/code/scan'),
          },
          {
            key: 'print',
            icon: (color) => <CodeIcon type="qr" size={40} color={color} />,
            title: 'A code to print',
            description: 'We make it, you stick it up',
            colors: rowColors[1],
            onPress: () => {
              useNewCodeStore.setState({ code: { type: 'qr', value: newPrintedValue() } });
              router.push({ pathname: '/code/name', params: { from: 'print' } });
            },
          },
          ...(canReadTags && purpose !== 'scan'
            ? [
                {
                  key: 'tag',
                  icon: (color: string) => <CodeIcon type="nfc" size={40} color={color} />,
                  title: 'An NFC tag',
                  description: 'Hold your phone to it once',
                  colors: rowColors[2],
                  onPress: addTag,
                },
              ]
            : []),
        ]}
      />
    </>
  );
}
