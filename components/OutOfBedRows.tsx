import { StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { Fonts } from '@/constants/Fonts';
import { Links } from '@/constants/Links';
import type { OutOfBed } from '@/lib/mornings/details';
import { deviceName } from '@/lib/utils/device';
import { count, describeDuration } from '@/lib/utils/time';
import { LinkRow } from './AboutRows';
import { OutlineButton } from './OutlineButton';
import { Fact, Section } from './StatRows';
import { useColorScheme } from './useColorScheme';
import { useMotionAccess } from './useMotionAccess';

/** When someone really got out of bed, if they let the app look at their steps (iOS). */
export function OutOfBedRows({ stats }: { stats: OutOfBed | null }) {
  const { status, ask, openSettings } = useMotionAccess();
  if (status === null || (status === 'unavailable' && !stats)) return null;

  return (
    <Section title="Out of bed">
      {stats && <Facts stats={stats} />}
      {status === 'authorized' && !stats && (
        <Words>
          About 20 minutes after your next alarm, you’ll see here when you got out of bed.
        </Words>
      )}
      {status === 'authorized' && stats?.known === 0 && (
        <Words>{`Your ${deviceName} counts steps only while you carry it.`}</Words>
      )}
      {status === 'notDetermined' && (
        <>
          <Words>
            {`Turning off an alarm isn’t the same as getting up. Your steps show when you got out of bed, and whether you went back. They stay on your ${deviceName}.`}
          </Words>
          <View style={styles.button}>
            <OutlineButton title="Use my steps" onPress={ask} />
          </View>
          <LinkRow label="Privacy" url={Links.privacy} />
        </>
      )}
      {status === 'denied' && (
        <>
          <Words>
            Alarming can’t see your steps, so it doesn’t know when you get out of bed. To change
            this, turn on Motion & Fitness in Settings.
          </Words>
          <View style={styles.button}>
            <OutlineButton title="Open Settings" onPress={openSettings} />
          </View>
        </>
      )}
    </Section>
  );
}

function Facts({ stats: { known, time, wentBack } }: { stats: OutOfBed }) {
  return (
    <>
      <Fact
        label="Usually out of bed after"
        value={time === null ? 'Unknown' : describeDuration(time)}
      />
      <Fact
        label="Went back to bed"
        value={known === 0 ? 'Unknown' : `${wentBack} of ${count(known, 'morning')}`}
      />
    </>
  );
}

function Words({ children }: { children: string }) {
  const colors = Colors[useColorScheme()];
  return <Text style={[styles.words, { color: colors.text }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  words: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 23,
  },
  button: {
    marginVertical: 16,
  },
});
