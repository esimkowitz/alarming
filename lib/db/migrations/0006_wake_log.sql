CREATE TABLE `wake_log` (
	`id` text PRIMARY KEY NOT NULL,
	`morning_id` text NOT NULL,
	`alarm_id` text,
	`alarm_label` text,
	`kind` text NOT NULL,
	`at` integer NOT NULL,
	`utc_offset_minutes` integer NOT NULL,
	`challenge` text,
	`forget_at` integer
);
