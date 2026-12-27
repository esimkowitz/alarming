import {
  clockAt,
  createMaze,
  findPath,
  glide,
  MAZE_SIZES,
  partsDone,
  SIDES,
  slide,
  swipe,
  wallsPath,
  type Glide,
  type Maze,
  type Point,
  type Side,
} from './maze';

const SEEDS = Array.from({ length: 200 }, (_, index) => index * 7919);

test('the same seed gives the same maze, and another one another', () => {
  expect(createMaze(7, 9, 42)).toEqual(createMaze(7, 9, 42));
  expect(createMaze(7, 9, 42).open).not.toEqual(createMaze(7, 9, 43).open);
});

test.each(Object.entries(MAZE_SIZES))('every %s maze can be solved', (_, { columns, rows }) => {
  for (const seed of SEEDS) {
    const maze = createMaze(columns, rows, seed);
    const path = findPath(maze, 0, columns * rows - 1);
    expect(path.at(0)).toBe(0);
    expect(path.at(-1)).toBe(columns * rows - 1);
  }
});

test('every cell can be reached, one way only', () => {
  for (const seed of SEEDS) {
    const maze = createMaze(8, 10, seed);
    for (let cell = 0; cell < maze.open.length; cell++) {
      expect(findPath(maze, 0, cell).length).toBeGreaterThan(0);
    }
    // Passages that join all cells without a circle: one fewer than there are cells
    const sides = maze.open.flatMap((open) => Object.values(SIDES).filter((side) => open & side));
    expect(sides.length / 2).toBe(maze.open.length - 1);
  }
});

/** A maze with passages between these neighbors only */
function mazeWith(columns: number, rows: number, passages: [number, number][]): Maze {
  const open = new Array<number>(columns * rows).fill(0);
  for (const [from, to] of passages) {
    const isBeside = to - from === 1;
    open[from] |= isBeside ? SIDES.right : SIDES.bottom;
    open[to] |= isBeside ? SIDES.left : SIDES.top;
  }
  return { columns, rows, open };
}

// 0 - 1 - 2 - 3
//         |
// 4   5   6   7
const corridor = mazeWith(4, 2, [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 6],
]);

test('a swipe slides the clock to the next side passage, or to the wall', () => {
  expect(slide(corridor, 0, SIDES.right)).toBe(2);
  expect(slide(corridor, 2, SIDES.right)).toBe(3);
  expect(slide(corridor, 3, SIDES.left)).toBe(2);
  expect(slide(corridor, 2, SIDES.left)).toBe(0);
  expect(slide(corridor, 2, SIDES.bottom)).toBe(6);
  expect(slide(corridor, 6, SIDES.top)).toBe(2);
});

test('a swipe into a wall leaves the clock where it is', () => {
  expect(slide(corridor, 0, SIDES.left)).toBe(0);
  expect(slide(corridor, 0, SIDES.top)).toBe(0);
  expect(slide(corridor, 6, SIDES.right)).toBe(6);
});

test('swipes alone lead through every maze', () => {
  for (const seed of SEEDS) {
    const maze = createMaze(7, 9, seed);
    const reached = new Set([0]);
    for (const cell of reached) {
      for (const side of Object.values(SIDES)) reached.add(slide(maze, cell, side));
    }
    expect(reached).toContain(62);
  }
});

/** A cell as a point, in cells across and down */
const at = (x: number, y: number): Point => ({ x, y });

/** Along the top to the side passage, then down it */
const roundTheCorner = [glide(corridor, 0, 0, 2), glide(corridor, 1, 2, 6)];

test('a glide keeps the line drawn as far as its end nearer the start', () => {
  const upToTheCorner = [at(0, 0), at(1, 0), at(2, 0)];
  expect(glide(corridor, 0, 2, 6)).toEqual({
    number: 0,
    from: at(2, 0),
    to: at(2, 1),
    kept: upToTheCorner,
  });
  // And back the same way
  expect(glide(corridor, 1, 6, 2).kept).toEqual(upToTheCorner);
});

test('the line ends where the clock is', () => {
  expect(clockAt([], 0)).toEqual({ head: at(0, 0), trail: [at(0, 0)] });
  expect(clockAt(roundTheCorner, 0.5)).toEqual({ head: at(1, 0), trail: [at(0, 0), at(1, 0)] });
});

test('a clock that is behind goes round the corner, not across it', () => {
  expect(clockAt(roundTheCorner, 1).head).toEqual(at(2, 0));
  expect(clockAt(roundTheCorner, 1.5)).toEqual({
    head: at(2, 0.5),
    trail: [at(0, 0), at(1, 0), at(2, 0), at(2, 0.5)],
  });
  expect(clockAt(roundTheCorner, 2).head).toEqual(at(2, 1));
});

test('only the latest glides are needed', () => {
  const latest = roundTheCorner.slice(1);
  expect(clockAt(latest, 1.5)).toEqual(clockAt(roundTheCorner, 1.5));
  // Further behind than they go back, the clock starts with the oldest
  expect(clockAt(latest, 0.5).head).toEqual(at(2, 0));
});

/** Whether a straight line from a cell to a point goes through no wall */
function isInPassages({ columns, open }: Maze, from: Point, to: Point) {
  if (from.x !== to.x && from.y !== to.y) return false;
  const across = Math.sign(to.x - from.x);
  const down = Math.sign(to.y - from.y);
  const side = across
    ? across > 0
      ? SIDES.right
      : SIDES.left
    : down > 0
      ? SIDES.bottom
      : SIDES.top;
  const length = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  for (let step = 0; step < length; step++) {
    const cell = (from.y + down * step) * columns + from.x + across * step;
    if (!(open[cell] & side)) return false;
  }
  return true;
}

test('through any run of swipes, the line and the clock stay in the passages', () => {
  for (const seed of SEEDS) {
    const maze = createMaze(7, 9, seed);
    const glides: Glide[] = [];
    let cell = 0;
    for (let number = 0; number < 40; number++) {
      const ways = Object.values(SIDES)
        .map((side) => slide(maze, cell, side))
        .filter((next) => next !== cell);
      const next = ways[(seed + number * number) % ways.length];
      glides.push(glide(maze, number, cell, next));
      cell = next;
    }

    for (let travelled = 0; travelled <= glides.length; travelled += 0.25) {
      const { head, trail } = clockAt(glides, travelled);
      expect(trail.at(-1)).toEqual(head);
      const isClear = trail.slice(1).every((to, index) => isInPassages(maze, trail[index], to));
      expect({ seed, travelled, isClear }).toEqual({ seed, travelled, isClear: true });
    }
  }
});

/** The sides swiped by a finger that goes through these points without lifting */
function sidesOf(...points: [number, number][]) {
  let anchor = { x: points[0][0], y: points[0][1] };
  let last: Side | null = null;
  const sides: Side[] = [];
  for (const [x, y] of points.slice(1)) {
    const next = swipe(anchor, { x, y }, last);
    anchor = next.anchor;
    if (next.side === null) continue;
    last = next.side;
    sides.push(next.side);
  }
  return sides;
}

/** Points along straight lines between these, as close as touches come */
function drag(...corners: [number, number][]): [number, number][] {
  const points = [corners[0]];
  corners.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = corners[index];
    for (let step = 1; step <= 40; step++) {
      points.push([fromX + ((x - fromX) * step) / 40, fromY + ((y - fromY) * step) / 40]);
    }
  });
  return points;
}

test('a finger that has gone far enough swipes that way', () => {
  expect(sidesOf(...drag([0, 0], [20, 0]))).toEqual([]);
  expect(sidesOf(...drag([0, 0], [30, 0]))).toEqual([SIDES.right]);
  expect(sidesOf(...drag([0, 0], [-30, 0]))).toEqual([SIDES.left]);
  expect(sidesOf(...drag([0, 0], [0, -30]))).toEqual([SIDES.top]);
  expect(sidesOf(...drag([0, 0], [0, 30]))).toEqual([SIDES.bottom]);
});

test('a long swipe moves once, even if it drifts', () => {
  expect(sidesOf(...drag([0, 0], [300, 0]))).toEqual([SIDES.right]);
  expect(sidesOf(...drag([0, 0], [300, 90]))).toEqual([SIDES.right]);
});

test('a diagonal is no swipe', () => {
  expect(sidesOf(...drag([0, 0], [100, 100]))).toEqual([]);
});

test('a finger can turn and go back without lifting', () => {
  expect(sidesOf(...drag([0, 0], [100, 0], [100, 40]))).toEqual([SIDES.right, SIDES.bottom]);
  expect(sidesOf(...drag([0, 0], [100, 0], [60, 0]))).toEqual([SIDES.right, SIDES.left]);
  expect(sidesOf(...drag([0, 0], [100, 0], [100, 60], [160, 60]))).toEqual([
    SIDES.right,
    SIDES.bottom,
    SIDES.right,
  ]);
  // A rounded corner
  expect(sidesOf(...drag([0, 0], [80, 0], [95, 15], [100, 60]))).toEqual([
    SIDES.right,
    SIDES.bottom,
  ]);
});

test('the way is done in three parts', () => {
  const solution = [0, 1, 2, 3, 4, 5, 6];
  expect(partsDone(solution, [0, 1])).toBe(0);
  expect(partsDone(solution, [0, 1, 2])).toBe(1);
  expect(partsDone(solution, [0, 1, 2, 3, 4])).toBe(2);
  expect(partsDone(solution, solution)).toBe(3);
});

test('the walls include the frame and every closed side once', () => {
  const maze = createMaze(3, 3, 5);
  // 12 sides inside a 3 × 3 board, of which the 8 passages are open
  expect(wallsPath(maze, 10).match(/M/g)).toHaveLength(1 + 4);
});
