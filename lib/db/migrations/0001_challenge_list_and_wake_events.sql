CREATE TABLE `wake_events` (
	`id` text PRIMARY KEY NOT NULL,
	`alarm_id` text NOT NULL,
	`alarm_label` text NOT NULL,
	`rang_at` text,
	`challenge_started_at` text,
	`finished_at` text NOT NULL,
	`challenges` text DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
ALTER TABLE `alarms` ADD `challenges` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
-- Hand-written: carry each alarm's single challenge over to the new list.
-- The level replaces the separate math difficulty and memory grid size.
UPDATE `alarms`
SET `challenges` = json_array(json_object(
	'type', `challenge_type`,
	'level', CASE
		WHEN `challenge_type` = 'math' AND json_extract(`challenge_config`, '$.mathDifficulty') = 'medium' THEN 'medium'
		WHEN `challenge_type` = 'memory' AND json_extract(`challenge_config`, '$.memoryGridSize') = '4x4' THEN 'medium'
		WHEN `challenge_type` = 'memory' AND json_extract(`challenge_config`, '$.memoryGridSize') = '4x6' THEN 'hard'
		ELSE 'easy'
	END,
	'targetIds', json(coalesce(json_extract(`challenge_config`, '$.targetIds'), '[]'))
))
WHERE `challenge_type` <> 'none';
