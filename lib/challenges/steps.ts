/** What is being solved: a challenge of the chain, or the sums in its place */
export interface Run {
  /** The challenge's place in the chain, from 0 */
  number: number;
  isSums: boolean;
}

export interface StepCount extends Run {
  done: number;
}

export const NO_STEPS: StepCount = { number: 0, isSums: false, done: 0 };

/** How many steps are done. Another challenge starts over, and so do sums in place of a started one. */
export const doneIn = (steps: StepCount, { number, isSums }: Run): number =>
  steps.number === number && steps.isSums === isSums ? steps.done : 0;

/** With one step more, or null if all were done already */
export function countStep(steps: StepCount, run: Run, total: number): StepCount | null {
  const done = doneIn(steps, run);
  return done < total ? { ...run, done: done + 1 } : null;
}
