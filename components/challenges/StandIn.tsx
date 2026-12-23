import { StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import type { ChallengeType } from '@/lib/types';
import { BigButton } from '../BigButton';
import { DoubleVision } from '../DoubleVision';
import { useColorScheme } from '../useColorScheme';
import type { ChallengeProps } from './types';

const TITLES: Record<ChallengeType, string> = {
  math: 'Math',
  memory: 'Memory',
  qr: 'Scan a code',
  nfc: 'Tap a tag',
};

/** Takes the place of a challenge that is not built yet. */
export function StandIn({ challenge, done, total, onStep }: ChallengeProps) {
  const { wake } = Colors[useColorScheme()];

  return (
    <View style={styles.standIn}>
      <View style={styles.title}>
        <DoubleVision size={52} blur={10 * (1 - done / total)} color={wake.text}>
          {TITLES[challenge.type]}
        </DoubleVision>
      </View>
      <BigButton title="Right answer" onPress={onStep} />
      <Text style={[styles.note, { color: wake.text }]}>
        This button stands in for the real challenge, which is not built yet.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  standIn: {
    flex: 1,
  },
  title: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
  },
});
