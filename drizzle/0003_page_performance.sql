CREATE INDEX IF NOT EXISTS `game_play_gameId_idx` ON `game_play` (`gameId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `cg_gameId_idx` ON `cg` (`gameId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `collection_game_collectionId_idx` ON `collection_game` (`collectionId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `collection_game_gameId_idx` ON `collection_game` (`gameId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `game_ost_songs_ostId_idx` ON `game_ost_songs` (`ostId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `game_record_playDate_idx` ON `game_record` (`playDate`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `game_record_gameId_playDate_idx` ON `game_record` (`gameId`,`playDate`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `guide_ending_routeId_idx` ON `guide_ending` (`routeId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `guide_route_guideId_idx` ON `guide_route` (`guideId`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `guide_step_endingId_idx` ON `guide_step` (`endingId`);
