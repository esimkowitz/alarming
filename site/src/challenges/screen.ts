import { describeToGo } from '../../../lib/utils/challengeProgress';
import { calmQuery } from '../calm';

const calm = calmQuery();

interface ScreenOptions {
  /** How many things have to be right */
  total: number;
  /** Says what to do, in place of how much is left */
  heading?: string;
  /** Starts from the beginning */
  start: () => void;
}

/**
 * What every challenge on the home page has around it, as `ChallengeFrame` has in the app: how much is
 * left, and colors that cool along the way. `--left` is what is still to do, from 1 to 0, and the styles
 * make everything as blurry as that.
 */
export class Screen {
  done = 0;
  /** When everything is right */
  onDone = () => {};
  private readonly root: HTMLElement;

  constructor(
    name: string,
    private readonly options: ScreenOptions
  ) {
    this.root = document.querySelector<HTMLElement>(`.hero .${name}`)!;
  }

  get isDone() {
    return this.done === this.options.total;
  }

  part<T extends HTMLElement = HTMLElement>(name: string): T {
    return this.root.querySelector<T>(`.${name}`)!;
  }

  restart() {
    this.done = 0;
    this.show();
    this.options.start();
  }

  /** Something was right */
  step() {
    if (this.isDone) return;
    this.done += 1;
    this.show();
    if (this.isDone) this.onDone();
  }

  /** Something was wrong */
  shake(element: Element) {
    if (calm.matches) return;
    const frames = [0, -12, 10, -7, 4, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    element.animate(frames, { duration: 300 });
  }

  /** To what takes the keys of a keyboard, if it is a single thing */
  focus() {
    const keys = this.root.querySelector<HTMLElement>('[data-keys]');
    (keys ?? this.root).focus({ preventScroll: true });
  }

  private show() {
    const { total, heading } = this.options;
    const share = this.done / total;
    this.part('to-go').textContent = this.isDone
      ? 'Done'
      : (heading ?? describeToGo(this.done, total));

    // Between two of the four colors from ringing to awake
    const color = Math.min(Math.floor(share * 3), 2);
    const part = Math.round((share * 3 - color) * 100);
    this.root.style.setProperty(
      '--now',
      `color-mix(in srgb, var(--wake-${color + 1}) ${part}%, var(--wake-${color}))`
    );
    this.root.style.setProperty('--left', String(1 - share));
  }
}
