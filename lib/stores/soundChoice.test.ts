import { useSoundChoiceStore } from './soundChoice';

test('a choice is handed over once, so the next alarm does not get it too', () => {
  const { open, choose, take } = useSoundChoiceStore.getState();
  open({ soundId: 'bell', volume: 0.75 });
  choose({ soundId: 'bounce' });

  expect(take()).toEqual({ soundId: 'bounce', volume: 0.75 });
  expect(take()).toBeNull();
});
