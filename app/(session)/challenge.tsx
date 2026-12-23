import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { ChallengeFrame } from '@/components/ChallengeFrame';
import { CHALLENGE_KINDS } from '@/components/challenges';
import { useSecondsUntil } from '@/components/useSecondsUntil';
import { finishChallenge, giveMoreTime } from '@/lib/scheduling/challenge';
import { useActiveAlarmStore } from '@/lib/stores/activeAlarm';
import { useAlarmsStore } from '@/lib/stores/alarms';
import { describeToGo } from '@/lib/utils/challengeProgress';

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

  const [steps, setSteps] = useState({ number, done: 0 });
  const done = steps.number === number ? steps.done : 0;
  // Two quick taps can arrive before the screen has updated
  const counted = useRef({ number, done: 0 });

  const challenge = challenges?.at(number);
  if (!challenges || !challenge) return null;
  const { Component, steps: stepsOf } = CHALLENGE_KINDS[challenge.type];
  const total = stepsOf(challenge);

  const handleStep = () => {
    if (counted.current.number !== number) counted.current = { number, done: 0 };
    if (counted.current.done >= total) return;

    counted.current.done += 1;
    const nowDone = counted.current.done;
    setSteps({ number, done: nowDone });
    const toGo = describeToGo(nowDone, total);
    if (toGo) AccessibilityInfo.announceForAccessibility(toGo);

    const saved =
      nowDone < total
        ? giveMoreTime(alarmId)
        : finishChallenge(alarmId, number, number === challenges.length - 1);
    saved.catch(console.error);
  };

  return (
    <ChallengeFrame
      number={number}
      count={challenges.length}
      done={done}
      total={total}
      secondsLeft={secondsLeft}
      soundIsQuiet={activeAlarm?.soundIsQuiet}
    >
      <Component key={number} challenge={challenge} done={done} total={total} onStep={handleStep} />
    </ChallengeFrame>
  );
}
