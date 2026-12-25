-- Hand-written: these sounds were removed from the app, so use the default instead.
UPDATE `alarms`
SET `sound_id` = 'bell'
WHERE `sound_id` IN ('bugle', 'man_laughing', 'quest');
--> statement-breakpoint
UPDATE `settings`
SET `value` = '"bell"'
WHERE `key` = 'defaultSoundId' AND `value` IN ('"bugle"', '"man_laughing"', '"quest"');
