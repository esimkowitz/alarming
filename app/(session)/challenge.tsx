import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ChallengeFrame } from '@/components/ChallengeFrame';
import { useChallengeRun } from '@/components/challenges/useChallengeRun';
import { challengesFor } from '@/lib/challenges/choose';
import { finishChallenge, giveMoreTime } from '@/lib/scheduling/challenge';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores/alarms';

/** Runs an alarm's challenges one after the other. There is no way back: they must be finished. */
export default function ChallengeScreen() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const alarm = useAlarmsStore((state) => state.alarms.find(({ id }) => id === alarmId));
  const challenges = alarm && challengesFor(alarm);
  const activeAlarm = useActiveAlarmStore((state) => state.activeAlarm);

  // After the last one nothing is active any more, but the screen is still there while it closes
  const [number, setNumber] = useState(activeAlarm?.challengesDone ?? 0);
  if (activeAlarm?.inChallengeMode && activeAlarm.challengesDone !== number) {
    setNumber(activeAlarm.challengesDone);
  }

  const { Component, props, done, total, heading } = useChallengeRun({
    challenge: challenges?.at(number),
    number,
    onProgress: () => void giveMoreTime(alarmId).catch(console.error),
    onFinish: (result) =>
      void finishChallenge(alarmId, number, number + 1 === challenges?.length, result).catch(
        console.error
      ),
  });

  if (!challenges || !Component || !props) return null;

  return (
    <ChallengeFrame
      number={number}
      count={challenges.length}
      done={done}
      total={total}
      heading={heading}
      deadline={activeAlarm?.challengeDeadline}
      soundIsQuiet={activeAlarm?.soundIsQuiet}
    >
      <Component key={number} {...props} />
    </ChallengeFrame>
  );
}
