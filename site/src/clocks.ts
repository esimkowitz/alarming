/**
 * Brings the clocks of a page to life: their hands show the time, and those marked `lively` answer a tap.
 * The logo stays at seven, and so do the ones in the phone, as its alarm rings then.
 * Nothing else moves on its own: a clock stays as drawn until someone taps it. What a tap does comes from
 * the app (`lib/clock/antics.ts`), and this carries it out. Without this script they are only pictures.
 */
import {
  createAntics,
  type ClockBody,
  HANDS_TURN,
  type Pace,
  type Step,
  STEP_PACE,
} from '../../lib/clock/antics';
import { EYE, FACES, handAngles, type Mood } from '../../lib/clock/faces';
import { turnTo } from '../../lib/utils/turn';
import { calmQuery } from './calm';
import { DRAWN_AT, faceSvg } from './drawing';

const calm = calmQuery();
const css = (pace: Pace) => `cubic-bezier(${pace.join(', ')})`;

/** Goes through the steps one after the other, from 0. `at` is what an element looks like on the way. */
function play(element: Element, steps: Step[], at: (value: number) => string) {
  const duration = steps.reduce((sum, { ms }) => sum + ms, 0);
  let time = 0;
  const frames = [{ to: 0, ms: 0 }, ...steps].map(({ to, ms }) => {
    time += ms;
    return { transform: at(to), offset: time / duration, easing: css(STEP_PACE) };
  });
  element.animate(frames, { duration });
}

export class Clock implements ClockBody {
  private readonly usual: Mood;
  private mood: Mood;
  private readonly angles = { ...DRAWN_AT };
  private readonly antics = createAntics(this);

  constructor(readonly svg: SVGSVGElement) {
    this.usual = svg.dataset.mood as Mood;
    this.mood = this.usual;
  }

  private part(name: string) {
    return this.svg.querySelector<SVGElement>(`.${name}`)!;
  }

  /** Turns the hands to a time, the shortest way */
  setTime(time: Date) {
    const angles = handAngles(time.getHours(), time.getMinutes());
    for (const name of ['minute', 'hour'] as const) {
      this.angles[name] = turnTo(this.angles[name], angles[name]);
      const { style } = this.part(name);
      style.transition = calm.matches
        ? 'none'
        : `transform ${HANDS_TURN.ms}ms ${css(HANDS_TURN.pace)}`;
      style.transform = `rotate(${this.angles[name]}deg)`;
    }
  }

  makeFace(mood: Mood | null) {
    this.mood = mood ?? this.usual;
    this.part('face').innerHTML = faceSvg(this.mood, this.svg.id);
    this.part('ghosts').style.display = FACES[this.mood].isDouble ? '' : 'none';
  }

  tilt(steps: Step[]) {
    if (!calm.matches) play(this.svg, steps, (angle) => `rotate(${angle}deg)`);
  }

  look(by: { x: number; y: number }, steps: Step[]) {
    if (calm.matches) return;
    const pupils = this.svg.querySelectorAll('.pupil');
    const { eyes, looksAround } = FACES[this.mood];
    eyes.forEach(({ dx = 0, dy = EYE.dy }, index) => {
      // Here he also looks around with the others. Their pupils are off to a side, and could leave the
      // eyes from there, so they look from the middle instead.
      const x = looksAround ? by.x : by.x - dx;
      const y = looksAround ? by.y : by.y + EYE.dy - dy;
      play(pupils[index], steps, (part) => `translate(${x * part}px, ${y * part}px)`);
    });
  }

  /** From now on he answers taps. He never moves on his own, so he stays as he is drawn until then. */
  answerTaps() {
    const isAwake = this.usual !== 'asleep';
    this.svg.addEventListener('click', () => this.antics.poke(isAwake));
  }
}

const clocks = [...document.querySelectorAll<SVGSVGElement>('svg.clock')].map(
  (svg) => new Clock(svg)
);
const onTime = clocks.filter(({ svg }) => !svg.closest('.brand, .phone'));
for (const clock of clocks) if (clock.svg.classList.contains('lively')) clock.answerTaps();

// A button beside a clock taps him
for (const button of document.querySelectorAll<HTMLElement>('[data-taps]')) {
  const svg = button.parentElement!.querySelector('svg.clock')!;
  button.addEventListener('click', () => svg.dispatchEvent(new MouseEvent('click')));
}

let timer = 0;
function showTime() {
  const now = new Date();
  for (const clock of onTime) clock.setTime(now);
  clearTimeout(timer);
  timer = window.setTimeout(showTime, 60_000 - (Date.now() % 60_000));
}
// Drawn once where the hands start, or there is nothing to turn from
requestAnimationFrame(() => requestAnimationFrame(showTime));
// A page in the background may have slept through a few minutes
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) showTime();
});
