-- IF NOT EXISTS: installs from before migrations already have these tables.
CREATE TABLE IF NOT EXISTS `alarms` (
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
	`challenge_type` text DEFAULT 'none' NOT NULL,
	`challenge_config` text DEFAULT '{}' NOT NULL,
	`mute_while_solving` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `scan_targets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`value` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
