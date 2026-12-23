-- Hand-written: these sounds were removed from the app, so use the default instead.
UPDATE `alarms`
SET `sound_id` = 'bell'
WHERE `sound_id` IN (
	'alarm_tone', 'beeps', 'cause_for_alarm', 'cheerful', 'electronic',
	'gentle', 'good_morning', 'short_beep', 'sony', 'vintage'
);
--> statement-breakpoint
UPDATE `settings`
SET `value` = '"bell"'
WHERE `key` = 'defaultSoundId' AND `value` IN (
	'"alarm_tone"', '"beeps"', '"cause_for_alarm"', '"cheerful"', '"electronic"',
	'"gentle"', '"good_morning"', '"short_beep"', '"sony"', '"vintage"'
);
