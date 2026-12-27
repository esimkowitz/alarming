/**
 * Brings the clocks of a page to life: their hands show the time, and those marked `lively` look around,
 * wink and answer a tap, as in the app. Without this script they are only pictures.
 *
 * Each picture is replaced with the clock of the app icon, with the hands and the face for its
 * `data-mood`. Those, and what he does, come from the app.
 */
import {
  GLANCE_MS,
  nextStir,
  reactionTo,
  SHAKE_MS,
  shakeTurns,
  stirDelay,
} from '../../lib/clock/antics';
import {
  EYE,
  type EyeAt,
  FACE_LINE,
  FACES,
  handAngles,
  HANDS,
  type Mood,
} from '../../lib/clock/faces';
import { turnTo } from '../../lib/utils/turn';
import drawing from './images/clock.svg?raw';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

function shape(tag: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

/** The icon's clock, in place of a picture. `id` keeps its gradients apart from those of the others. */
function draw(image: HTMLImageElement, id: string): SVGSVGElement {
  const place = document.createElement('div');
  place.innerHTML = drawing
    .replace(/ id="(\w+)"/g, ` id="${id}$1"`)
    .replace(/url\(#(\w+)\)/g, `url(#${id}$1)`);
  const svg = place.querySelector('svg')!;
  svg.setAttribute('class', image.className);
  svg.setAttribute('width', image.getAttribute('width')!);
  svg.setAttribute('height', image.getAttribute('height')!);
  if (image.alt) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', image.alt);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  image.replaceWith(svg);
  return svg;
}

export class Clock {
  readonly svg: SVGSVGElement;
  private readonly usual: Mood;
  private readonly id: string;
  private readonly hands: { element: SVGElement; angle: number }[];
  private pupils: { element: SVGElement; eye: EyeAt }[] = [];
  /** The face he makes now */
  private mood: Mood;
  private taps = 0;
  private faceTimer = 0;
  private glanceTimer = 0;

  constructor(image: HTMLImageElement, index: number) {
    this.usual = image.dataset.mood as Mood;
    this.mood = this.usual;
    this.id = `clock${index}-`;
    this.svg = draw(image, this.id);

    // From where the picture had them, so that they turn to the time
    const start = handAngles(7, 0);
    this.hands = (['minute', 'hour'] as const).map((name) => {
      const { length, width } = HANDS[name];
      const element = shape('path', {
        d: `M0 0V-${length}`,
        stroke: HANDS.color,
        'stroke-width': width,
        'stroke-linecap': 'round',
      });
      element.style.transform = `rotate(${start[name]}deg)`;
      return { element, angle: start[name] };
    });
    this.part('hands').replaceChildren(
      ...this.hands.map(({ element }) => element),
      ...HANDS.cap.map(({ radius, color }) => shape('circle', { r: radius, fill: color }))
    );
    this.show(this.usual);
  }

  private part(name: string) {
    return this.svg.querySelector<SVGElement>(`#${this.id}${name}`)!;
  }

  /** Turns the hands to a time, the shortest way */
  setTime(time: Date) {
    const angles = handAngles(time.getHours(), time.getMinutes());
    [angles.minute, angles.hour].forEach((angle, index) => {
      const hand = this.hands[index];
      hand.angle = turnTo(hand.angle, angle);
      hand.element.style.transition = calm.matches
        ? 'none'
        : `transform ${HANDS.turnMs}ms cubic-bezier(0.65, 0, 0.35, 1)`;
      hand.element.style.transform = `rotate(${hand.angle}deg)`;
    });
  }

  private show(mood: Mood) {
    clearTimeout(this.glanceTimer);
    this.mood = mood;
    const { eyes, lines, mouth } = FACES[mood];
    this.pupils = eyes.map((eye) => ({
      eye,
      element: shape('circle', { cx: eye.x, cy: EYE.y, r: EYE.pupil, fill: `url(#${this.id}pup)` }),
    }));
    this.look(null, 0);
    this.part('face').replaceChildren(
      ...this.pupils.flatMap(({ eye, element }) => [
        shape('circle', { cx: eye.x, cy: EYE.y, r: EYE.radius, fill: '#fff' }),
        element,
      ]),
      ...lines.map(({ d, width }) =>
        shape('path', {
          d,
          fill: 'none',
          stroke: FACE_LINE,
          'stroke-width': width,
          'stroke-linecap': 'round',
        })
      ),
      ...(mouth ? [shape('path', { d: mouth, fill: `url(#${this.id}mouth)` })] : [])
    );
    // Only startled he is seen double
    this.part('ghosts').style.display = mood === 'startled' ? '' : 'none';
  }

  /** Moves the pupils to where an awake face would look, or back to where they belong */
  private look(at: { x: number; y: number } | null, ms: number) {
    for (const { element, eye } of this.pupils) {
      const x = at ? at.x : (eye.dx ?? 0);
      const y = at ? EYE.dy + at.y : (eye.dy ?? EYE.dy);
      element.style.transition = `transform ${ms}ms ease-in-out`;
      element.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  private makeFace(mood: Mood, ms: number) {
    clearTimeout(this.faceTimer);
    this.show(mood);
    this.faceTimer = window.setTimeout(() => this.show(this.usual), ms);
  }

  private get isAwake() {
    return this.usual !== 'asleep';
  }

  /** Answers a tap */
  poke() {
    const { mood, ms, shake } = reactionTo(this.taps++, this.isAwake);
    this.makeFace(mood, ms);
    if (calm.matches) return;
    const turns = [0, ...shakeTurns(shake)];
    this.svg.animate(
      turns.map((angle) => ({ transform: `rotate(${angle}deg)`, easing: 'ease-in-out' })),
      { duration: SHAKE_MS * (turns.length - 1) }
    );
  }

  /** Winks, or looks somewhere for a moment */
  private stir() {
    const next = nextStir();
    if ('wink' in next) {
      this.makeFace('winking', next.wink);
      return;
    }
    // Not in the middle of a face he makes
    if (this.mood !== this.usual) return;
    this.look(next.glance, GLANCE_MS.there);
    this.glanceTimer = window.setTimeout(
      () => this.look(null, GLANCE_MS.back),
      GLANCE_MS.there + GLANCE_MS.stay
    );
  }

  private get isSeen() {
    const { top, bottom } = this.svg.getBoundingClientRect();
    return !document.hidden && bottom > 0 && top < innerHeight;
  }

  /** From now on he answers taps, and does something now and then unless he sleeps */
  comeAlive() {
    this.svg.addEventListener('click', () => this.poke());
    if (!this.isAwake) return;
    const later = () => {
      window.setTimeout(() => {
        // Nothing moves on its own with Reduce Motion on
        if (this.isSeen && !calm.matches) this.stir();
        later();
      }, stirDelay());
    };
    later();
  }
}

const clocks = [...document.querySelectorAll<HTMLImageElement>('img.clock')].map(
  (image, index) => new Clock(image, index)
);
for (const clock of clocks) if (clock.svg.classList.contains('lively')) clock.comeAlive();

let timer = 0;
function showTime() {
  const now = new Date();
  for (const clock of clocks) clock.setTime(now);
  clearTimeout(timer);
  timer = window.setTimeout(showTime, 60_000 - (Date.now() % 60_000));
}
// Drawn once where the hands start, or there is nothing to turn from
requestAnimationFrame(() => requestAnimationFrame(showTime));
// A page in the background may have slept through a few minutes
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) showTime();
});
