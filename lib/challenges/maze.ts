import type { ChallengeLevel } from '../types';

export const MAZE_SIZES: Record<ChallengeLevel, { columns: number; rows: number }> = {
  easy: { columns: 7, rows: 9 },
  medium: { columns: 8, rows: 10 },
  hard: { columns: 10, rows: 13 },
};

/** The sides of a cell, as bits */
export const SIDES = { top: 1, right: 2, bottom: 4, left: 8 } as const;

/** Cells are numbered row by row from the top left, where the way starts. It ends at the last one. */
export interface Maze {
  columns: number;
  rows: number;
  /** For each cell, the sides without a wall */
  open: number[];
}

/** The same numbers for the same seed (mulberry32) */
function randomFrom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function neighbors({ columns, rows }: Pick<Maze, 'columns' | 'rows'>, cell: number) {
  const column = cell % columns;
  const row = Math.floor(cell / columns);
  return [
    row > 0 && { cell: cell - columns, side: SIDES.top, back: SIDES.bottom },
    column < columns - 1 && { cell: cell + 1, side: SIDES.right, back: SIDES.left },
    row < rows - 1 && { cell: cell + columns, side: SIDES.bottom, back: SIDES.top },
    column > 0 && { cell: cell - 1, side: SIDES.left, back: SIDES.right },
  ].filter((neighbor) => neighbor !== false);
}

/**
 * Digs passages from cell to cell, backing up at dead ends, until all are reached. So there is
 * exactly one way between any two cells.
 */
export function createMaze(
  columns: number,
  rows: number,
  seed = Math.floor(Math.random() * 2 ** 32)
): Maze {
  const random = randomFrom(seed);
  const maze: Maze = { columns, rows, open: new Array<number>(columns * rows).fill(0) };
  const path = [0];
  while (path.length > 0) {
    const cell = path[path.length - 1];
    const unvisited = neighbors(maze, cell).filter((neighbor) => maze.open[neighbor.cell] === 0);
    if (unvisited.length === 0) {
      path.pop();
      continue;
    }
    const next = unvisited[Math.floor(random() * unvisited.length)];
    maze.open[cell] |= next.side;
    maze.open[next.cell] |= next.back;
    path.push(next.cell);
  }
  return maze;
}

/** The cells from one to the other, both included. Empty if there is no way. */
export function findPath(maze: Maze, from: number, to: number): number[] {
  const cameFrom = new Map<number, number>([[from, from]]);
  const queue = [from];
  for (const cell of queue) {
    if (cell === to) break;
    for (const neighbor of neighbors(maze, cell)) {
      if (!(maze.open[cell] & neighbor.side) || cameFrom.has(neighbor.cell)) continue;
      cameFrom.set(neighbor.cell, cell);
      queue.push(neighbor.cell);
    }
  }
  if (!cameFrom.has(to)) return [];
  const path = [to];
  while (path[0] !== from) path.unshift(cameFrom.get(path[0])!);
  return path;
}

export type Side = (typeof SIDES)[keyof typeof SIDES];

/**
 * Where the clock is after a swipe to one side: it goes on until there is a wall ahead or a passage
 * off the way, where there is something to decide.
 */
export function slide({ columns, open }: Maze, from: number, side: Side): number {
  const step = {
    [SIDES.top]: -columns,
    [SIDES.right]: 1,
    [SIDES.bottom]: columns,
    [SIDES.left]: -1,
  };
  const isAlongRows = side === SIDES.left || side === SIDES.right;
  const across = isAlongRows ? SIDES.top | SIDES.bottom : SIDES.left | SIDES.right;

  let cell = from;
  while (open[cell] & side) {
    cell += step[side];
    if (open[cell] & across) break;
  }
  return cell;
}

export interface Point {
  x: number;
  y: number;
}

/** One slide of the clock, in cells across and down */
export interface Glide {
  /** Counted from the first swipe, which is 0 */
  number: number;
  from: Point;
  to: Point;
  /** The part of the line that stays drawn all through it: the way to the end nearer the start */
  kept: Point[];
}

/** How long the clock takes to slide to where a swipe sends it */
export const GLIDE_MS = 120;

export function glide(maze: Maze, number: number, from: number, to: number): Glide {
  const before = findPath(maze, 0, from);
  const after = findPath(maze, 0, to);
  const point = (cell: number) => ({ x: cell % maze.columns, y: Math.floor(cell / maze.columns) });
  return {
    number,
    from: point(from),
    to: point(to),
    kept: (before.length < after.length ? before : after).map(point),
  };
}

/**
 * Where the clock is, and the line from the start to it. `travelled` counts in glides: 1.5 is half way
 * through the second. Only the latest glides need to be given.
 */
export function clockAt(glides: Glide[], travelled: number): { head: Point; trail: Point[] } {
  'worklet';
  if (glides.length === 0) return { head: { x: 0, y: 0 }, trail: [{ x: 0, y: 0 }] };
  const since = travelled - glides[0].number;
  const index = Math.max(0, Math.min(Math.floor(since), glides.length - 1));
  const { from, to, kept } = glides[index];
  const part = Math.max(0, Math.min(since - index, 1));
  const head = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
  return { head, trail: [...kept, head] };
}

/** How far a finger goes before it is a swipe */
const SWIPE = 24;
/** How much longer than wide a swipe is, or it is a diagonal */
const STRAIGHT = 1.5;
/** How far to the side a finger may stray while it goes on, for each point ahead */
const DRIFT = 0.5;

/**
 * Whether a finger on its way from the anchor has swiped, and where to measure from next. `last` is the
 * side it swiped before without lifting: going on that way is not another swipe, and the anchor comes
 * along, so that a turn is measured from the corner.
 */
export function swipe(
  anchor: Point,
  point: Point,
  last: Side | null
): { side: Side | null; anchor: Point } {
  const from = last === null ? anchor : follow(anchor, point, last);
  const dx = point.x - from.x;
  const dy = point.y - from.y;
  const long = Math.max(Math.abs(dx), Math.abs(dy));
  const short = Math.min(Math.abs(dx), Math.abs(dy));
  if (long < SWIPE || long < short * STRAIGHT) return { side: null, anchor: from };

  let side: Side;
  if (Math.abs(dx) > Math.abs(dy)) side = dx > 0 ? SIDES.right : SIDES.left;
  else side = dy > 0 ? SIDES.bottom : SIDES.top;
  return { side: side === last ? null : side, anchor: point };
}

/** The anchor, taken along as far as the finger went on the same way */
function follow(anchor: Point, point: Point, side: Side): Point {
  const isAlongRows = side === SIDES.left || side === SIDES.right;
  const [along, across] = isAlongRows ? (['x', 'y'] as const) : (['y', 'x'] as const);
  const sign = side === SIDES.right || side === SIDES.bottom ? 1 : -1;

  const ahead = (point[along] - anchor[along]) * sign;
  if (ahead <= 0) return anchor;
  const strayed = point[across] - anchor[across];
  const taken = Math.sign(strayed) * Math.min(Math.abs(strayed), ahead * DRIFT);
  return { ...anchor, [along]: point[along], [across]: anchor[across] + taken };
}

/** Parts of the way, each a sign of progress */
export const MAZE_STEPS = 3;

/** How many parts of the way are done. All routes to a later cell lead through the earlier ones. */
export function partsDone(solution: number[], trail: number[]): number {
  const visited = new Set(trail);
  let done = 0;
  for (let part = 1; part <= MAZE_STEPS; part++) {
    if (visited.has(solution[Math.round(((solution.length - 1) * part) / MAZE_STEPS)])) done = part;
  }
  return done;
}

/** The walls of the maze as one SVG path, for cells of a size */
export function wallsPath({ columns, rows, open }: Maze, size: number): string {
  const width = columns * size;
  const height = rows * size;
  let path = `M0 0H${width}V${height}H0Z`;
  open.forEach((sides, cell) => {
    const column = cell % columns;
    const row = Math.floor(cell / columns);
    // Each wall belongs to the cell before it, and the frame is drawn already
    if (column < columns - 1 && !(sides & SIDES.right)) {
      path += `M${(column + 1) * size} ${row * size}v${size}`;
    }
    if (row < rows - 1 && !(sides & SIDES.bottom)) {
      path += `M${column * size} ${(row + 1) * size}h${size}`;
    }
  });
  return path;
}
