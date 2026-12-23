const WORDS = 'Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve'.split(' ');

/** "Two to go", or null if there is only one thing to do. */
export function describeToGo(done: number, total: number): string | null {
  const left = total - done;
  if (left <= 0) return 'Done';
  if (total === 1) return null;
  if (left === 1) return 'Last one';
  return `${WORDS[left - 2] ?? left} to go`;
}

/** How much is done of all challenges together, from 0 to 1. Each counts the same. */
export function shareDone(progress: {
  /** The current challenge, from 0 */
  number: number;
  count: number;
  done: number;
  total: number;
}): number {
  return (progress.number + progress.done / progress.total) / progress.count;
}
