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
export function createMaze(columns: number, rows: number, seed: number): Maze {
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

/** How far a quick finger may get ahead of the clock */
const REACH = 3;

/**
 * Where the clock is after the finger reached a cell: there, if it is a few steps along the passages,
 * and otherwise where it was, so that it can't jump a wall.
 */
export function moveTo(maze: Maze, from: number, finger: number): number {
  const path = findPath(maze, from, finger);
  return path.length > 0 && path.length <= REACH + 1 ? finger : from;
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
