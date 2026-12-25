import { createMaze, findPath, MAZE_SIZES, moveTo, partsDone, SIDES, wallsPath } from './maze';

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

test('the clock follows the finger along the passages, but not through walls or far ahead', () => {
  const maze = createMaze(7, 9, 1);
  const path = findPath(maze, 0, 62);
  expect(moveTo(maze, 0, path[1])).toBe(path[1]);
  expect(moveTo(maze, 0, path[3])).toBe(path[3]);
  expect(moveTo(maze, 0, path[4])).toBe(0);
  expect(moveTo(maze, 0, 62)).toBe(0);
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
