CREATE INDEX `game_id_map_provider_external_idx` ON `game_id_map` (`provider`,lower(trim("externalId")));
