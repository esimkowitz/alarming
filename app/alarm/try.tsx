import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { ChallengeFrame } from '@/components/ChallengeFrame';
import { useChallengeRun } from '@/components/challenges/useChallengeRun';
import type { Challenge } from '@/lib/types';

/** Long enough to see it in focus */
const DONE_MS = 900;

/** A challenge from the editor, to see what it is like. There is no alarm, and nothing is recorded. */
export default function TryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ challenge: string }>();
  const [challenge] = useState(() => JSON.parse(params.challenge) as Challenge);

  const [isDone, setIsDone] = useState(false);
  const { Component, props, done, total, heading } = useChallengeRun({
    challenge,
    number: 0,
    onFinish: () => setIsDone(true),
  });

  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(() => router.back(), DONE_MS);
    return () => clearTimeout(timer);
  }, [isDone, router]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} />
      <ChallengeFrame
        number={0}
        count={1}
        done={done}
        total={total}
        heading={heading}
        onClose={() => router.back()}
      >
        {Component && props && <Component {...props} />}
      </ChallengeFrame>
    </>
  );
}
