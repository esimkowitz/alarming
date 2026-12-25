PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_alarms` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text DEFAULT 'Alarm' NOT NULL,
	`hour` integer NOT NULL,
	`minute` integer NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`repeat_days` text DEFAULT '[]' NOT NULL,
	`sound_id` text DEFAULT 'argon' NOT NULL,
	`volume` real DEFAULT 1 NOT NULL,
	`fade_in_seconds` integer DEFAULT 0 NOT NULL,
	`snooze_duration_minutes` integer DEFAULT 10 NOT NULL,
	`max_snoozes` integer DEFAULT 3 NOT NULL,
	`challenges` text DEFAULT '[]' NOT NULL,
	`wake_check_minutes` integer DEFAULT 0 NOT NULL,
	`mute_while_solving` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_alarms`("id", "label", "hour", "minute", "enabled", "repeat_days", "sound_id", "volume", "fade_in_seconds", "snooze_duration_minutes", "max_snoozes", "challenges", "wake_check_minutes", "mute_while_solving", "created_at", "updated_at") SELECT "id", "label", "hour", "minute", "enabled", "repeat_days", "sound_id", "volume", "fade_in_seconds", "snooze_duration_minutes", "max_snoozes", "challenges", "wake_check_minutes", "mute_while_solving", "created_at", "updated_at" FROM `alarms`;--> statement-breakpoint
DROP TABLE `alarms`;--> statement-breakpoint
ALTER TABLE `__new_alarms` RENAME TO `alarms`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
-- Hand-written: these sounds were removed from the app, so use the default instead.
UPDATE `alarms`
SET `sound_id` = 'argon'
WHERE `sound_id` IN ('bugle', 'man_laughing', 'quest');
--> statement-breakpoint
UPDATE `settings`
SET `value` = '"argon"'
WHERE `key` = 'defaultSoundId' AND `value` IN ('"bugle"', '"man_laughing"', '"quest"');
