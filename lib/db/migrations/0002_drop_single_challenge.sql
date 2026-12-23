-- Hand-written: rebuild the table instead of dropping two columns. Installs from
-- before migrations have different defaults (such as a sound that no longer
-- exists), and this leaves every install with the same table.
CREATE TABLE `__new_alarms` (
	`id` text PRIMARY KEY NOT NULL,
	`label` text DEFAULT 'Alarm' NOT NULL,
	`hour` integer NOT NULL,
	`minute` integer NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`repeat_days` text DEFAULT '[]' NOT NULL,
	`sound_id` text DEFAULT 'bell' NOT NULL,
	`volume` real DEFAULT 1 NOT NULL,
	`snooze_duration_minutes` integer DEFAULT 10 NOT NULL,
	`max_snoozes` integer DEFAULT 3 NOT NULL,
	`challenges` text DEFAULT '[]' NOT NULL,
	`mute_while_solving` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_alarms`
SELECT `id`, `label`, `hour`, `minute`, `enabled`, `repeat_days`, `sound_id`, `volume`,
	`snooze_duration_minutes`, `max_snoozes`, `challenges`, `mute_while_solving`, `created_at`, `updated_at`
FROM `alarms`;
--> statement-breakpoint
DROP TABLE `alarms`;
--> statement-breakpoint
ALTER TABLE `__new_alarms` RENAME TO `alarms`;
