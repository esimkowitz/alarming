import { isNewHere, nextStep } from './next';

describe('the welcome', () => {
  test('is for someone who has no alarm and has not seen it', () => {
    expect(isNewHere({ hasSeenWelcome: false }, [])).toBe(true);
  });

  test('is not shown twice, also after quitting with an alarm set', () => {
    expect(isNewHere({ hasSeenWelcome: true }, [])).toBe(false);
    expect(isNewHere({ hasSeenWelcome: false }, [{}])).toBe(false);
  });
});

describe('after explaining how it works', () => {
  test('a new phone is asked', () => {
    expect(nextStep('notDetermined', 'authorized')).toBe('allow');
  });

  test('the question is skipped if there is nothing left to ask', () => {
    expect(nextStep('authorized', 'authorized')).toBe('alarm');
  });

  test('a no is explained, as iOS asks only once', () => {
    expect(nextStep('denied', 'authorized')).toBe('denied');
  });

  // Android allows alarms by itself, and an iPhone may have been asked before we used notifications
  test('someone who was only asked about alarms is asked about notifications', () => {
    expect(nextStep('authorized', 'notDetermined')).toBe('allow');
  });

  test.each(['denied', 'notificationOnly'] as const)(
    'an alarm still rings with %s, so its first one can be set',
    (screen) => {
      expect(nextStep('authorized', screen)).toBe('alarm');
    }
  );
});
