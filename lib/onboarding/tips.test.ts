import { nextTip, placeSaveTip, placeTip, scrollFor, TIPS, tipWords, type Tip } from './tips';

describe('the order', () => {
  test('goes from the top of the editor to Save, and ends there', () => {
    const seen: Tip[] = [];
    for (let tip: Tip | null = TIPS[0]; tip; tip = nextTip(tip)) seen.push(tip);
    expect(seen).toEqual(['time', 'days', 'stop', 'volume', 'save']);
  });
});

describe('the words', () => {
  const iPhone = { isIos: true, hasTags: true, canSnooze: true };
  const android = { isIos: false, hasTags: false, canSnooze: true };

  test('only offer what the phone has', () => {
    expect(tipWords('stop', iPhone).text).toContain('Tap a tag');
    expect(tipWords('stop', android).text).not.toContain('tag');
    expect(tipWords('volume', iPhone).text).toContain('test');
    expect(tipWords('volume', android).text).not.toContain('test');
  });

  test('say that a volume button snoozes, if it does', () => {
    expect(tipWords('volume', iPhone).text).toContain('a volume button snoozes it');
    expect(tipWords('volume', { ...iPhone, canSnooze: false }).text).not.toContain('snooze');
    // Nobody has tried on Android what a volume button does
    expect(tipWords('volume', android).text).not.toContain('snooze');
  });

  test('name the controls of each system', () => {
    expect(tipWords('time', iPhone).text).toContain('wheel');
    expect(tipWords('time', android).text).not.toContain('wheel');
    expect(tipWords('save', iPhone).text).toContain('check');
    expect(tipWords('save', android).text).not.toContain('check');
  });
});

describe('the place on a phone', () => {
  const page = { width: 390, isWide: false, top: 102, bottom: 810 };
  const days = { x: 20, y: 292, width: 350, height: 62 };

  test('is below what it points at, as wide as the page', () => {
    const place = placeTip('days', days, 150, page);
    expect(place.top).toBeGreaterThan(days.y + days.height);
    expect(place.left).toBe(390 - place.left - place.width);
    expect(place.arrow.side).toBe('top');
  });

  test.each(['time', 'days', 'stop', 'volume'] as const)('has an arrow to the %s', (tip) => {
    const { left, arrow } = placeTip(tip, days, 150, page);
    expect(left + arrow.at).toBeGreaterThan(days.x);
    expect(left + arrow.at).toBeLessThan(days.x + days.width);
  });

  test('keeps the arrow out of the curve of the corner', () => {
    const edge = { x: 0, y: 740, width: 390, height: 120 };
    const { width, arrow } = placeTip('stop', edge, 150, page);
    expect(arrow.at).toBeGreaterThanOrEqual(30);
    expect(arrow.at).toBeLessThanOrEqual(width - 30);
  });
});

describe('the place side by side', () => {
  const page = { width: 315, isWide: true, top: 30, bottom: 480 };
  const stop = { x: 24, y: 311, width: 267, height: 113 };
  const volume = { x: 339, y: 126, width: 267, height: 48 };

  test('is over the other half, so that it hides nothing it is about', () => {
    const right = placeTip('stop', stop, 190, page);
    expect(right.left).toBeGreaterThanOrEqual(315);
    expect(right.left + right.width).toBeLessThanOrEqual(630);
    expect(right.arrow.side).toBe('left');

    const left = placeTip('volume', volume, 190, page);
    expect(left.left).toBeGreaterThanOrEqual(0);
    expect(left.left + left.width).toBeLessThanOrEqual(315);
    expect(left.arrow.side).toBe('right');
  });

  test('stays on the page, with the arrow still at the middle of its part', () => {
    const low = placeTip('stop', stop, 190, page);
    expect(low.top + 190).toBeLessThanOrEqual(480);
    expect(low.top + low.arrow.at).toBe(311 + 113 / 2);

    const high = placeTip('volume', { ...volume, y: 40 }, 190, page);
    expect(high.top).toBeGreaterThanOrEqual(30);
    expect(high.top + high.arrow.at).toBe(40 + 48 / 2);
  });

  test('goes along with a part far down a long page', () => {
    const place = placeTip('stop', { ...stop, y: 900 }, 190, page);
    expect(place.arrow.at).toBeLessThan(190);
    expect(place.top + place.arrow.at).toBe(900 + 113 / 2);
  });
});

describe('the place of the last tip', () => {
  test('is below a button in the bar at the top, at the right', () => {
    const { left, top, width, arrow } = placeSaveTip(150, { width: 390, top: 102 });
    expect(top).toBeGreaterThan(102);
    expect(left + width).toBeLessThan(390);
    expect(arrow.side).toBe('top');
    // The button is 44 wide, 16 from the edge
    expect(left + arrow.at).toBe(390 - 16 - 22);
  });

  test('is beside a button in the side column', () => {
    const { left, top, width, arrow } = placeSaveTip(150, { width: 870, top: 30, buttonAt: 209 });
    expect(left + width).toBeLessThan(870);
    expect(arrow.side).toBe('right');
    expect(top + arrow.at).toBe(209);
  });

  test('starts below the edge when it is taller than there is room above the button', () => {
    const { top, arrow } = placeSaveTip(500, { width: 390, top: 30, buttonAt: 209 });
    expect(top).toBe(30);
    expect(top + arrow.at).toBe(209);
  });
});

describe('scrolling', () => {
  const view = { top: 102, bottom: 800 };

  test('leaves the page alone if the part and its tip can be seen', () => {
    expect(scrollFor({ top: 300, bottom: 600 }, view, 0)).toBe(0);
    expect(scrollFor({ top: 300, bottom: 600 }, view, 50)).toBe(50);
  });

  test('goes down just far enough', () => {
    expect(scrollFor({ top: 600, bottom: 900 }, view, 0)).toBe(100);
  });

  test('goes back up to a part above', () => {
    expect(scrollFor({ top: 300, bottom: 600 }, view, 400)).toBe(198);
  });

  test('shows the end if both do not fit, as the buttons are there', () => {
    expect(scrollFor({ top: 300, bottom: 1200 }, view, 0)).toBe(400);
  });

  test('never goes above the start', () => {
    expect(scrollFor({ top: 60, bottom: 300 }, view, 20)).toBe(0);
  });
});
