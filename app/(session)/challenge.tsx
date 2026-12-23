import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ChallengeFrame } from '@/components/ChallengeFrame';
import { CHALLENGE_KINDS, useSteps } from '@/components/challenges';
import { useSecondsUntil } from '@/components/useSecondsUntil';
import { finishChallenge, giveMoreTime } from '@/lib/scheduling/challenge';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores/alarms';

/** Runs an alarm's challenges one after the other. There is no way back: they must be finished. */
export default function ChallengeScreen() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const challenges = useAlarmsStore((state) =>
    state.alarms.find(({ id }) => id === alarmId)
  )?.challenges;
  const activeAlarm = useActiveAlarmStore((state) => state.activeAlarm);
  const secondsLeft = useSecondsUntil(activeAlarm?.challengeDeadline);

  // After the last one nothing is active any more, but the screen is still there while it closes
  const [number, setNumber] = useState(activeAlarm?.challengesDone ?? 0);
  if (activeAlarm?.inChallengeMode && activeAlarm.challengesDone !== number) {
    setNumber(activeAlarm.challengesDone);
  }

  const challenge = challenges?.at(number);
  const total = challenge ? CHALLENGE_KINDS[challenge.type].steps(challenge) : 1;
  const { done, onStep } = useSteps({
    number,
    total,
    onProgress: () => void giveMoreTime(alarmId).catch(console.error),
    onFinish: () =>
      void finishChallenge(alarmId, number, number + 1 === challenges?.length).catch(console.error),
  });

  if (!challenges || !challenge) return null;
  const { Component } = CHALLENGE_KINDS[challenge.type];

  return (
    <ChallengeFrame
      number={number}
      count={challenges.length}
      done={done}
      total={total}
      secondsLeft={secondsLeft}
      soundIsQuiet={activeAlarm?.soundIsQuiet}
    >
      <Component key={number} challenge={challenge} done={done} total={total} onStep={onStep} />
    </ChallengeFrame>
  );
}
