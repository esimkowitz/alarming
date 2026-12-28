import { extendChallengeDeadline, finishChallenge, setChallengeSound } from 'expo-alarm';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ChallengeFrame } from '@/components/ChallengeFrame';
import { useChallengeRun } from '@/components/challenges/useChallengeRun';
import { challengesFor } from '@/lib/challenges/choose';
import { answerBy, useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores/alarms';

/** Runs an alarm's challenges one after the other. There is no way back: they must be finished. */
export default function ChallengeScreen() {
  const { alarmId } = useLocalSearchParams<{ alarmId: string }>();
  const alarm = useAlarmsStore((state) => state.alarms.find(({ id }) => id === alarmId));
  const challenges = alarm && challengesFor(alarm);
  const session = useActiveAlarmStore((state) => state.session);

  // After the last one nothing is active any more, but the screen is still there while it closes
  const [number, setNumber] = useState(session?.challengesDone ?? 0);
  if (session?.phase === 'challenge' && session.challengesDone !== number) {
    setNumber(session.challengesDone);
  }

  const { Component, props, done, total, heading } = useChallengeRun({
    challenge: challenges?.at(number),
    number,
    onProgress: () => void extendChallengeDeadline(alarmId).catch(console.error),
    onFinish: (result) =>
      void finishChallenge(alarmId, number, JSON.stringify(result)).catch(console.error),
  });

  if (!challenges || !Component || !props) return null;

  return (
    <ChallengeFrame
      number={number}
      count={challenges.length}
      done={done}
      total={total}
      heading={heading}
      deadline={answerBy(session)}
      soundIsQuiet={session?.soundIsQuiet}
      soundOn={session?.soundInChallenge}
      onSoundChange={
        session?.phase === 'challenge'
          ? (isOn) => void setChallengeSound(alarmId, isOn).catch(console.error)
          : undefined
      }
    >
      <Component key={number} {...props} />
    </ChallengeFrame>
  );
}
