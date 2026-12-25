# Game Metadata

## Overview

Metadata features write external platform data into the local library: release info, developer, tags, artwork, characters, and play progress. Supported platforms are enabled and configured under **Settings → Platforms**.

## Data Sources and Uses

| Source | Uses | Account / Credentials |
| --- | --- | --- |
| Bangumi | Search entries, import collections, sync play status, sync characters, pilgrimage data | Linking an account is required for collections and status sync |
| VNDB | Search entries, update metadata, sync play status, sync characters | Linking an account is required for collections and status sync |
| YMGal | Search entries, import collections, sync characters | Linking an account is required for collections |
| Steam | Search entries, import Steam collection, sync playtime, read achievements | Steam credentials and account linking required |
| SteamGridDB | Search covers, backgrounds, icons, logos | API credentials required |
| Meting / Enhanced | NetEase Music and other audio sources for OST search, playback, and track download | Fill in fields as required by the source |
| Video parsing | PV parsing configuration on the platform settings page | Fill in fields as prompted |

Public search and personal collection access may require different settings. If a collection is missing, confirm the account is linked and readable.

## Connect a Platform

1. Open **Settings → Platforms** and enable the needed sources in **Platform Visibility**.
2. Complete account linking where required (Bangumi, VNDB, YMGal, Steam).
3. Fill in credentials or form fields for sources that require them and save.
4. For Bangumi / VNDB, configure status mappings between local statuses and platform statuses, including "Do not sync".

## Update a Game

1. Choose **Update Metadata** from the context menu or actions in game details.
2. Search by name and select an entry; for titles with multiple editions, search with the entry ID from the platform page.
3. Check the edition, artwork, and developer before applying.

Updating metadata only changes metadata and keeps the existing executable path. Re-match to fix a wrong cover.

## Import a Platform Collection

1. Open **Game Library → Add → Import from a Third Party** and choose a platform.
2. Select games and confirm.
3. For games installed on disk, select the local executable in the game's **Settings**.

## Sync Play Status

1. Link a Bangumi or VNDB account under **Settings → Platforms** and configure status mappings.
2. Link the correct platform entry in game details (via external source IDs in game settings).
3. Edit the play status and confirm pushing it to the platform.
4. Enable Steam playtime sync on the Steam account card in platform settings.

## Choose a Source by Task

| Goal | Setup and Next Step |
| --- | --- |
| Search visual novel metadata | Enable Bangumi, VNDB, or YMGal and update metadata in game details |
| Import Steam games or read playtime | Configure Steam credentials, link the account, then import collections or sync playtime from the corresponding entry |
| Change cover, background, or icon | Configure SteamGridDB and use image selection or image search in game settings |
| Sync characters | Under Related Characters in game details, choose Bangumi, VNDB, or YMGal and verify the game ID for that source |
| Play or download NetEase Music tracks | Configure Meting or Enhanced in platform settings. If Enhanced uses the local SDK, start the service first. Test a playable album before batch import |

## Image Search and External Source IDs

- **Image Search**: In game **Settings**, search images from configured sources by keyword with an NSFW filter and image type/source selection.
- **External Source IDs**: Maintain per-platform entry IDs in game settings for precise matching, character sync, Steam achievements, and pilgrimage.

See [Game Library](./game-library) for bulk import and updates, and [Discover Games](./discover) for browsing external entries.
