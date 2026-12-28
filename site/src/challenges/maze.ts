import {
  clockAt,
  createMaze,
  findPath,
  type Glide,
  glide,
  GLIDE_MS,
  type Maze,
  MAZE_SIZES,
  MAZE_STEPS,
  partsDone,
  type Point,
  type Side,
  SIDES,
  slide,
  swipe,
  wallsPath,
} from '../../../lib/challenges/maze';
import type { Mood } from '../../../lib/clock/faces';
import { faceSvg } from '../drawing';
import { Screen } from './screen';

const { columns, rows } = MAZE_SIZES.easy;
const GOAL = columns * rows - 1;
/** Of a cell, as drawn: see the size of the board in home.css */
const CELL = 48;

const ARROWS: Record<string, Side> = {
  ArrowUp: SIDES.top,
  ArrowRight: SIDES.right,
  ArrowDown: SIDES.bottom,
  ArrowLeft: SIDES.left,
};

export function mazeChallenge(): Screen {
  let maze: Maze;
  let solution: number[];
  let at = 0;
  let glides: Glide[] = [];
  /** How many glides the clock is through */
  let travelled = 0;
  let frame = 0;

  const screen = new Screen('maze-screen', {
    total: MAZE_STEPS,
    heading: 'Find the way out',
    start() {
      maze = createMaze(columns, rows, Math.floor(Math.random() * 2 ** 32));
      solution = findPath(maze, 0, GOAL);
      at = 0;
      glides = [];
      travelled = 0;
      cancelAnimationFrame(frame);
      screen.part('walls').setAttribute('d', wallsPath(maze, CELL));
      makeFace('oneEyeOpen');
      draw();
    },
  });
  const board = screen.part('board');
  const clock = screen.part('clock');

  function makeFace(mood: Mood) {
    clock.querySelector('.face')!.innerHTML = faceSvg(mood, clock.id);
  }

  /** The clock and the line behind it both come from `clockAt`, so that neither gets ahead */
  function draw() {
    const { head, trail } = clockAt(glides, travelled);
    const [x, y] = [head.x, head.y].map((cells) => (cells + 0.5) * CELL);
    screen.part('traveller').style.transform = `translate(${x}px, ${y}px)`;
    const points = trail.map((point) => `${(point.x + 0.5) * CELL} ${(point.y + 0.5) * CELL}`);
    screen.part('trail').setAttribute('d', `M${points.join('L')}`);
  }

  /** Goes through one glide after the other, so that it never cuts a corner */
  function travel() {
    cancelAnimationFrame(frame);
    const from = travelled;
    let start: number | undefined;
    const go = (now: number) => {
      start ??= now;
      const part = Math.min((now - start) / GLIDE_MS, 1);
      travelled = from + (glides.length - from) * part;
      draw();
      if (part < 1) frame = requestAnimationFrame(go);
    };
    frame = requestAnimationFrame(go);
  }

  function move(side: Side) {
    if (at === GOAL) return;
    const next = slide(maze, at, side);
    if (next === at) return;
    glides.push(glide(maze, glides.length, at, next));
    at = next;
    travel();

    const parts = partsDone(solution, findPath(maze, 0, next));
    while (screen.done < parts) screen.step();
    if (screen.isDone) makeFace('awake');
  }

  // The one finger that is followed
  let touch: { id: number; anchor: Point; last: Side | null } | null = null;
  board.addEventListener('pointerdown', (event) => {
    if (touch) return;
    touch = { id: event.pointerId, anchor: { x: event.clientX, y: event.clientY }, last: null };
    // A swipe goes on past the edge of the board
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener('pointermove', (event) => {
    if (touch?.id !== event.pointerId) return;
    const { side, anchor } = swipe(
      touch.anchor,
      { x: event.clientX, y: event.clientY },
      touch.last
    );
    touch.anchor = anchor;
    if (side === null) return;
    touch.last = side;
    move(side);
  });
  for (const end of ['pointerup', 'pointercancel'] as const) {
    board.addEventListener(end, (event) => {
      if (touch?.id === event.pointerId) touch = null;
    });
  }

  board.addEventListener('keydown', (event) => {
    const side = ARROWS[event.key];
    if (!side || event.metaKey || event.ctrlKey || event.altKey) return;
    // Or the page scrolls
    event.preventDefault();
    move(side);
  });

  screen.restart();
  return screen;
}
