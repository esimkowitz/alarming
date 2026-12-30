#!/usr/bin/env python3
"""Tries every theory of how an AlarmKit alarm can ring beside two other Live Activities.

    loop.py <simulator> [--only name,name] [--wait seconds] [--again]

Appends to results.tsv and skips what is already in it, so it can be stopped, extended and run again. The apps
must be installed and allowed to set alarms. The verdict is whether iOS starts the player of the alarm's sound.
"""
import argparse, datetime, os, re, subprocess, time

LAB, BARE = 'app.alarming.lab', 'app.alarming.bare'
# name: (what it would mean if it rings, arguments, options)
THEORIES = {
    'control-0': ('nothing in the way', '', {'others': 0}),
    'control-1': ('one other activity', '', {'others': 1}),
    'baseline': ('what Alarming does now', '', {}),
    'transient-alone': ('a scheduled transient Live Activity rings without AlarmKit', '-starts transient@0 -count 0', {}),
    'standard-alone': ('a scheduled Live Activity rings without AlarmKit', '-starts standard@0 -count 0', {}),
    'transient-before': ('a scheduled transient one makes room', '-starts transient@5', {}),
    'transient-just-before': ('the same, a second before', '-starts transient@1', {}),
    'transient-same': ('the same, at the same moment', '-starts transient@0', {}),
    'standard-before': ('a scheduled one gets a slot by its alert', '-starts standard@6', {}),
    'standard-before-high': ('the same with a high score', '-starts standard@6 -score 1e300', {}),
    'burst-same': ('several alarms at one moment', '-count 4', {}),
    'burst-1s': ('several alarms, a second apart', '-count 6 -gap 1', {}),
    'burst-3s': ('several alarms, 3 s apart', '-count 5 -gap 3', {}),
    'post-countdown': ("Apple's own snooze", '-second countdown', {}),
    'custom-second': ('a second button of our own', '-second custom', {}),
    'pre-countdown': ('a schedule with a countdown before it', '-when pre', {}),
    'timer': ('a timer', '-when timer', {}),
    'timer-post': ("a timer with Apple's snooze", '-when timer -second countdown', {}),
    'pre-post': ('a countdown before and after', '-when pre -second countdown', {}),
    'all-presentations': ('every presentation (Gemini)', '-present all', {}),
    'default-sound': ('the default sound', '-sound default', {}),
    'relative': ('a time of day instead of a date', '-when relative', {}),
    'relative-post': ("a time of day with Apple's snooze", '-when relative -second countdown', {}),
    'other-metadata': ('metadata that no widget draws', '-meta other', {}),
    'no-metadata': ('no metadata', '-meta none', {}),
    'no-live-activities': ('an app without a widget extension', '-seconds 12', {'app': BARE}),
    'set-first': ('the alarm was set before the others came', '-seconds 45', {'order': 'first'}),
    'pre-first': ('its countdown began before the others', '-when pre -seconds 45 -lead 43', {'order': 'first'}),
    'hold-first': ('our Live Activity was there first', '-hold now -seconds 45', {'order': 'first'}),
    'hold-unseen-first': ('the same, drawing nothing', '-hold now -own unseen -seconds 45', {'order': 'first'}),
    'hold-last': ('our Live Activity came last', '-hold now', {}),
    'app-open': ('Alarming is open', '', {'open': True}),
    'baseline-again': ('still silent, so the results hold', '', {}),
}

args = argparse.ArgumentParser()
args.add_argument('device'); args.add_argument('--only'); args.add_argument('--again', action='store_true')
args.add_argument('--wait', type=float, default=10, help='how long after the alarm to wait for its sound')
args.add_argument('--out', default='/tmp/lab198')
args = args.parse_args()
os.makedirs(args.out, exist_ok=True)
LOG, RESULTS = f'{args.out}/loop.log', f'{args.out}/results.tsv'


def sim(*command, timeout=60):
    try:
        return subprocess.run(['xcrun', 'simctl', *command], capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return None


def lines(start):
    """What was logged since a position in the file."""
    with open(LOG, errors='replace') as file:
        file.seek(start)
        return file.read().split('\n')


def launch(app, *arguments, done=None):
    """Opens an app and waits until it says that it is done."""
    for _ in range(4):
        start = os.path.getsize(LOG)
        sim('launch', '--terminate-running-process', args.device, app, *arguments)
        if done is None:
            time.sleep(1.5); return ''
        end = time.time() + 15
        while time.time() < end:
            for line in lines(start):
                if found := re.search(done, line): return found.group(1)
            time.sleep(0.3)
    return None


def others(count):
    for number, name in enumerate(['one', 'two']):
        app = f'test.blocker.{name}'
        launch(app, '-blocker', 'start' if number < count else 'end', done=rf'\[LAB198\] {app} (done|failed.*)')


def clear_island():
    """An alarm that rang leaves an empty Live Activity, whose place the app's next alarm takes. That would make
    the next theory look right, so SpringBoard starts again, which forgets it."""
    sim('spawn', args.device, 'launchctl', 'kickstart', '-k', 'system/com.apple.SpringBoard')
    sim('spawn', args.device, 'launchctl', 'stop', 'com.apple.SpringBoard')
    time.sleep(8)


def try_theory(name, arguments, options):
    app = options.get('app', LAB)
    status = r'\[LAB198\] (?:bare )?status (.*)'
    for each in {LAB, app}: launch(each, '-lab', 'clean', done=status)
    others(0)
    clear_island()
    cleared = os.path.getsize(LOG)
    first = options.get('order') == 'first'
    if not first: others(options.get('others', 2))
    begin = os.path.getsize(LOG)
    answer = launch(app, '-lab', 'spec', '-name', name, *arguments.split(), done=status) or 'no answer'
    if not answer.startswith('done'): return f'ERROR {answer}', '', ''
    due = float(answer.split()[1])
    if first: others(2)
    if not options.get('open'): launch('com.apple.Preferences')
    # Both others must have a place, or the trial proves nothing
    slots = len(set(re.findall(r'ActivityID: (\S+)\] System aperture element is created and activate', '\n'.join(lines(cleared)))))
    time.sleep(max(0, due - 1 - time.time()))
    sim('io', args.device, 'screenshot', f'{args.out}/{name}-before.png')
    verdict, late = 'SILENT', ''
    while time.time() < due + args.wait:
        sounds = [l for l in lines(begin) if 'ToneLibrary:Playback' in l and re.search(r'-play(Alert|…)', l) and '"<none>"' not in l]
        if sounds:
            verdict = 'RANG'
            kind = re.search(r'type = ([^;>]+)', sounds[0])
            at = datetime.datetime.strptime(sounds[0][:23], '%Y-%m-%d %H:%M:%S.%f').timestamp()
            late = f'{at - due:.1f}s {kind.group(1) if kind else ""}'
            time.sleep(2); break
        time.sleep(0.5)
    sim('io', args.device, 'screenshot', f'{args.out}/{name}-after.png')
    text = '\n'.join(lines(begin))
    signs = {'queued': 'added to pending activities', 'no element': 'No element found for alerting',
             'took our own place': 'Swapping item', 'element': '] Element for alerting', 'crash': 'uncaught exception'}
    return verdict, late, ', '.join([f'{slots} slots taken'] + [k for k, v in signs.items() if v in text])


done = set()
if os.path.exists(RESULTS) and not args.again:
    done = {line.split('\t')[0] for line in open(RESULTS)}
stream = subprocess.Popen(
    ['xcrun', 'simctl', 'spawn', args.device, 'log', 'stream', '--level', 'debug', '--style', 'compact', '--predicate',
     'eventMessage CONTAINS "[LAB198]" OR (process == "SpringBoard" AND (subsystem == "com.apple.ToneLibrary" OR '
     '(subsystem == "com.apple.SpringBoard" AND category == "Activity") OR eventMessage CONTAINS "uncaught exception"))'],
    stdout=open(LOG, 'a'), stderr=subprocess.DEVNULL)
time.sleep(4)
try:
    for name, (meaning, arguments, options) in THEORIES.items():
        if name in done or args.only and name not in args.only.split(','): continue
        began = time.time()
        verdict, late, signs = try_theory(name, arguments, options)
        row = f'{name}\t{verdict}\t{late}\t{signs}\t{meaning}'
        print(f'{row}\t({time.time() - began:.0f} s)', flush=True)
        with open(RESULTS, 'a') as file: file.write(row + '\n')
finally:
    stream.terminate()
