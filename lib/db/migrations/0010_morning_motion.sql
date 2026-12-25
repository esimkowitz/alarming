CREATE TABLE `morning_motion` (
	`morning_id` text PRIMARY KEY NOT NULL,
	`first_steps_at` integer,
	`went_back_at` integer,
	`checked_at` integer NOT NULL
);
