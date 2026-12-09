ALTER TABLE `game_completion_event` RENAME TO `game_status_event`;
--> statement-breakpoint
ALTER TABLE `game_status_event` RENAME COLUMN `completedAt` TO `changedAt`;
--> statement-breakpoint
ALTER TABLE `game_status_event` ADD `previousStatus` integer;
--> statement-breakpoint
ALTER TABLE `game_status_event` ADD `status` integer NOT NULL DEFAULT 3;
--> statement-breakpoint
ALTER TABLE `game_status_event` ADD `previousName` text;
--> statement-breakpoint
ALTER TABLE `game_status_event` ADD `statusName` text;
--> statement-breakpoint
DROP INDEX `game_completion_event_game_idx`;
--> statement-breakpoint
CREATE INDEX `game_status_event_game_idx` ON `game_status_event` (`gameId`);
--> statement-breakpoint
CREATE TRIGGER `game_play_record_status_change`
AFTER UPDATE OF `status` ON `game_play`
WHEN OLD.`status` IS NOT NEW.`status`
  AND EXISTS (SELECT 1 FROM `game_info` WHERE `id` = NEW.`gameId`)
  AND EXISTS (SELECT 1 FROM `game_status` WHERE `id` = NEW.`status`)
  AND (OLD.`status` IS NULL OR EXISTS (SELECT 1 FROM `game_status` WHERE `id` = OLD.`status`))
BEGIN
  INSERT INTO `game_status_event` (`gameId`, `changedAt`, `previousStatus`, `status`, `previousName`, `statusName`)
  VALUES (
    NEW.`gameId`,
    strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    OLD.`status`,
    NEW.`status`,
    (SELECT `name` FROM `game_status` WHERE `id` = OLD.`status`),
    (SELECT `name` FROM `game_status` WHERE `id` = NEW.`status`)
  );
END;
