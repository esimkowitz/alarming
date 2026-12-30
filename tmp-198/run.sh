#!/bin/bash
# Usage: run.sh <-only-testing arguments…>. With LOOP=1 it then tries every theory in loop.py.
set -x
cd "$(dirname "$0")"
OUT=/tmp/lab198; mkdir -p $OUT
xcrun simctl list runtimes; xcrun simctl list devices available | grep -E '^--|iPhone'
UDID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices']
c=[(tuple(int(x) for x in k.split('iOS-')[1].split('-')),v['udid'],v['name']) for k,l in d.items() if 'iOS-' in k for v in l if v['name']=='iPhone 17']
want=tuple(int(x) for x in '${RUNTIME:-0}'.split('.'))
c.sort(); c=[x for x in c if x[0][:len(want)]==want] or c
print(c[-1][1]); print(c[-1],file=sys.stderr)")
which xcodegen || brew install xcodegen
mkdir -p gen; cp -R ../packages/expo-alarm/ios gen/engine
if ! xcodebuild -version | grep -q 'Xcode 27'; then
  # The iOS 27 SDK is not there, so leave out what only Siri needs
  rm gen/engine/ClockIntents.swift
  python3 - <<'P'
import re
p = 'gen/engine/AlarmEngine.swift'
s = open(p).read()
s, n = re.subn(r'\n        if #available\(iOS 27\.0, \*\).*?\n        }(?=\n)', '', s, flags=re.S)
assert n == 1
open(p, 'w').write(s)
P
fi
xcodegen generate || exit 1
xcrun simctl boot "$UDID"; xcrun simctl bootstatus "$UDID" -b
xcodebuild build-for-testing -project Lab198.xcodeproj -scheme Lab -destination "id=$UDID" -derivedDataPath dd > $OUT/build.log 2>&1 \
  || { grep -E 'error:|warning: .*Lab' $OUT/build.log | sort -u | head -60; tail -40 $OUT/build.log; exit 1; }
xcrun simctl spawn "$UDID" log stream --level debug --style compact --predicate \
  'process IN {"mobiletimerd","liveactivitiesd","Lab","Bare"} OR (process == "SpringBoard" AND (eventMessage CONTAINS[c] "alarm" OR eventMessage CONTAINS[c] "aperture" OR eventMessage CONTAINS[c] "activit" OR eventMessage CONTAINS[c] "alert" OR subsystem CONTAINS[c] "aperture"))' \
  > $OUT/system.log 2>&1 &
LOG=$!
for app in dd/Build/Products/Debug-iphonesimulator/{Lab,Bare,BlockerOne,BlockerTwo,BlockerThree}.app; do xcrun simctl install "$UDID" "$app"; done
xcodebuild test-without-building -project Lab198.xcodeproj -scheme Lab -destination "id=$UDID" -derivedDataPath dd "$@" > $OUT/test.log 2>&1
grep -E 'LAB198-NOTE|error|failed|Test Suite' $OUT/test.log
kill $LOG
[ -n "$LOOP" ] && python3 loop.py "$UDID" --wait "${WAIT:-20}" --out $OUT
set +x
cd $OUT; ls
echo "What iOS decided:"
grep -hE 'No element found for alerting|added to pending activities|removed from pending|Element for alerting|started, creating system aperture|uncaught exception|LAB198\] (begin|alarms|status|OWN)|\[Swapping|Play sound: |TLAlert.*-play|can present alert' system.log | cut -c12-300 | awk '!s[$0]++'
for f in *.png; do sips -s format jpeg -s formatOptions 60 -Z 900 "$f" --out "${f%.png}.jpg" > /dev/null; done
tar czf /tmp/lab198.tgz $(ls | grep -E '\.(jpg|txt|tsv|log)$')
# Artifacts cannot be downloaded where these are read, but the log can
echo "BEGIN-LAB198"; base64 -b 4000 -i /tmp/lab198.tgz; echo "END-LAB198"
true
