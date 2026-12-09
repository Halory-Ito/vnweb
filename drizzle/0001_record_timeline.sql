CREATE TABLE `game_completion_event` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`gameId` integer NOT NULL,
	`completedAt` text NOT NULL,
	FOREIGN KEY (`gameId`) REFERENCES `game_info`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `game_completion_event_game_idx` ON `game_completion_event` (`gameId`);
--> statement-breakpoint
ALTER TABLE `game_record` ADD `endedAt` text;
