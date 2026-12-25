// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from lib/db/migrations
// Run `task generate:migrations` to regenerate

export default {
  journal: {
    entries: [
      { idx: 0, when: 1797987167401, tag: '0000_baseline', breakpoints: true },
      { idx: 1, when: 1797987213259, tag: '0001_challenge_list_and_wake_events', breakpoints: true },
      { idx: 2, when: 1797987213671, tag: '0002_drop_single_challenge', breakpoints: true },
      { idx: 3, when: 1797997604104, tag: '0003_fade_in', breakpoints: true },
      { idx: 4, when: 1798002702832, tag: '0004_replace_sounds', breakpoints: true },
      { idx: 5, when: 1798005230721, tag: '0005_wake_check', breakpoints: true },
      { idx: 6, when: 1798056670153, tag: '0006_wake_log', breakpoints: true },
      { idx: 7, when: 1798056670918, tag: '0007_drop_wake_events', breakpoints: true },
      { idx: 8, when: 1798058822382, tag: '0008_challenge_result', breakpoints: true },
      { idx: 9, when: 1798157613543, tag: '0009_remove_attribution_sounds', breakpoints: true },
    ],
  },
  migrations: {
    m0000: "-- IF NOT EXISTS: installs from before migrations already have these tables.\nCREATE TABLE IF NOT EXISTS `alarms` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`label` text DEFAULT 'Alarm' NOT NULL,\n\t`hour` integer NOT NULL,\n\t`minute` integer NOT NULL,\n\t`enabled` integer DEFAULT true NOT NULL,\n\t`repeat_days` text DEFAULT '[]' NOT NULL,\n\t`sound_id` text DEFAULT 'bell' NOT NULL,\n\t`volume` real DEFAULT 1 NOT NULL,\n\t`snooze_duration_minutes` integer DEFAULT 10 NOT NULL,\n\t`max_snoozes` integer DEFAULT 3 NOT NULL,\n\t`challenge_type` text DEFAULT 'none' NOT NULL,\n\t`challenge_config` text DEFAULT '{}' NOT NULL,\n\t`mute_while_solving` integer DEFAULT true NOT NULL,\n\t`created_at` text NOT NULL,\n\t`updated_at` text NOT NULL\n);\n--> statement-breakpoint\nCREATE TABLE IF NOT EXISTS `scan_targets` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`name` text NOT NULL,\n\t`type` text NOT NULL,\n\t`value` text NOT NULL,\n\t`created_at` text NOT NULL\n);\n--> statement-breakpoint\nCREATE TABLE IF NOT EXISTS `settings` (\n\t`key` text PRIMARY KEY NOT NULL,\n\t`value` text NOT NULL\n);\n",
    m0001: "CREATE TABLE `wake_events` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`alarm_id` text NOT NULL,\n\t`alarm_label` text NOT NULL,\n\t`rang_at` text,\n\t`challenge_started_at` text,\n\t`finished_at` text NOT NULL,\n\t`challenges` text DEFAULT '[]' NOT NULL\n);\n--> statement-breakpoint\nALTER TABLE `alarms` ADD `challenges` text DEFAULT '[]' NOT NULL;--> statement-breakpoint\n-- Hand-written: carry each alarm's single challenge over to the new list.\n-- The level replaces the separate math difficulty and memory grid size.\nUPDATE `alarms`\nSET `challenges` = json_array(json_object(\n\t'type', `challenge_type`,\n\t'level', CASE\n\t\tWHEN `challenge_type` = 'math' AND json_extract(`challenge_config`, '$.mathDifficulty') = 'medium' THEN 'medium'\n\t\tWHEN `challenge_type` = 'memory' AND json_extract(`challenge_config`, '$.memoryGridSize') = '4x4' THEN 'medium'\n\t\tWHEN `challenge_type` = 'memory' AND json_extract(`challenge_config`, '$.memoryGridSize') = '4x6' THEN 'hard'\n\t\tELSE 'easy'\n\tEND,\n\t'targetIds', json(coalesce(json_extract(`challenge_config`, '$.targetIds'), '[]'))\n))\nWHERE `challenge_type` <> 'none';\n",
    m0002: "-- Hand-written: rebuild the table instead of dropping two columns. Installs from\n-- before migrations have different defaults (such as a sound that no longer\n-- exists), and this leaves every install with the same table.\nCREATE TABLE `__new_alarms` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`label` text DEFAULT 'Alarm' NOT NULL,\n\t`hour` integer NOT NULL,\n\t`minute` integer NOT NULL,\n\t`enabled` integer DEFAULT true NOT NULL,\n\t`repeat_days` text DEFAULT '[]' NOT NULL,\n\t`sound_id` text DEFAULT 'bell' NOT NULL,\n\t`volume` real DEFAULT 1 NOT NULL,\n\t`snooze_duration_minutes` integer DEFAULT 10 NOT NULL,\n\t`max_snoozes` integer DEFAULT 3 NOT NULL,\n\t`challenges` text DEFAULT '[]' NOT NULL,\n\t`mute_while_solving` integer DEFAULT true NOT NULL,\n\t`created_at` text NOT NULL,\n\t`updated_at` text NOT NULL\n);\n--> statement-breakpoint\nINSERT INTO `__new_alarms`\nSELECT `id`, `label`, `hour`, `minute`, `enabled`, `repeat_days`, `sound_id`, `volume`,\n\t`snooze_duration_minutes`, `max_snoozes`, `challenges`, `mute_while_solving`, `created_at`, `updated_at`\nFROM `alarms`;\n--> statement-breakpoint\nDROP TABLE `alarms`;\n--> statement-breakpoint\nALTER TABLE `__new_alarms` RENAME TO `alarms`;\n",
    m0003: "ALTER TABLE `alarms` ADD `fade_in_seconds` integer DEFAULT 0 NOT NULL;",
    m0004: "-- Hand-written: these sounds were removed from the app, so use the default instead.\nUPDATE `alarms`\nSET `sound_id` = 'bell'\nWHERE `sound_id` IN (\n\t'alarm_tone', 'beeps', 'cause_for_alarm', 'cheerful', 'electronic',\n\t'gentle', 'good_morning', 'short_beep', 'sony', 'vintage'\n);\n--> statement-breakpoint\nUPDATE `settings`\nSET `value` = '\"bell\"'\nWHERE `key` = 'defaultSoundId' AND `value` IN (\n\t'\"alarm_tone\"', '\"beeps\"', '\"cause_for_alarm\"', '\"cheerful\"', '\"electronic\"',\n\t'\"gentle\"', '\"good_morning\"', '\"short_beep\"', '\"sony\"', '\"vintage\"'\n);\n",
    m0005: "ALTER TABLE `alarms` ADD `wake_check_minutes` integer DEFAULT 0 NOT NULL;",
    m0006: "CREATE TABLE `wake_log` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`morning_id` text NOT NULL,\n\t`alarm_id` text,\n\t`alarm_label` text,\n\t`kind` text NOT NULL,\n\t`at` integer NOT NULL,\n\t`utc_offset_minutes` integer NOT NULL,\n\t`challenge` text,\n\t`forget_at` integer\n);\n",
    m0007: "DROP TABLE `wake_events`;",
    m0008: "ALTER TABLE `wake_log` ADD `fallback` text;--> statement-breakpoint\nALTER TABLE `wake_log` ADD `mistakes` integer;",
    m0009: "-- Hand-written: these sounds were removed from the app, so use the default instead.\nUPDATE `alarms`\nSET `sound_id` = 'bell'\nWHERE `sound_id` IN ('bugle', 'man_laughing', 'quest');\n--> statement-breakpoint\nUPDATE `settings`\nSET `value` = '\"bell\"'\nWHERE `key` = 'defaultSoundId' AND `value` IN ('\"bugle\"', '\"man_laughing\"', '\"quest\"');\n",
  },
};
