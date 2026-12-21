# Backup and Restore

## Overview

vnweb provides two independent backup types:

| Type | Target | Entry |
| --- | --- | --- |
| Game Save Backup | Save files written by games | **Settings → Backup → Game Saves** |
| Library Backup | vnweb database, settings, image assets, and records | **Settings → Backup → Local Backup** |

Library backups can be exported as a local ZIP or synced to another device via WebDAV / S3.

## Back Up Game Saves Automatically

1. Open **Settings → Backup → Game Saves**, enable save backup, and choose a backup folder.
2. In each game's **Settings**, set **Save Path** to the folder where the game writes progress.
3. Launch the game through vnweb, exit normally, and verify a copy exists in the backup folder.
4. Open **Save History** in game details to view backups and restore a chosen copy.

## Export or Restore Your Library

1. Review the included categories under **Settings → Backup**.
2. Under **Local Backup**, click **Export To** and choose where to save the ZIP.
3. Export your current library first as a safeguard before restoring.
4. Click **Import From** and select the ZIP, then follow the prompts.
5. Restart vnweb and return to the backup page to check the restore result.

The following machine settings are preserved and not overwritten by a restore: listening port, IP access mode, IP allowlist and blocklist, and database path.

## Sync to Another Device (WebDAV / S3)

1. Open **Settings → Backup → Sync Server** and add or open a sync configuration.
2. Choose the method and fill in the fields:
   - **WebDAV**: server address, username, password
   - **S3**: endpoint, bucket, region, access credentials; adjust path style only if required by the provider
3. Test the connection and save.
4. On the source device choose **Upload Now**, review the categories and size, and click **Confirm Upload**.
5. Configure the same location on the other device, check the remote backup date and restore scope, download, and restart vnweb to apply the backup.

The default remote path is `/vnweb-backup`.

## Import from Other Platforms

Supports Playnite, Vnite, and PotatoVN.

1. Prepare the export file or note the local database/export folder path in the source app.
2. Open **Settings → Backup → Import from Other Platforms** and click **Import** for the source.
3. Select the file or local directory, review the preview, and pick fields to import: developer, play status, play records, collections, game memories (Vnite), character data (PotatoVN), duplicate matching, and conflict handling.
4. Review duplicate handling, run the import, and verify new entries and records in the library.
5. If game locations changed, select executable and save folders again in game settings.

Supported formats by source:

| Source | Accepted Formats | Directory Import | Additional Support |
| --- | --- | --- | --- |
| Playnite | `.zip`, `.json`, `.db` | Supported | — |
| Vnite | `.zip`, `.json` | Supported | Game memories |
| PotatoVN | `.zip`, `.json` | Supported | Character data |

## Choose the Right Backup

| What to Keep | How to Do It |
| --- | --- |
| Saves written by a game | **Settings → Backup → Game Saves**, then set the game's save path |
| vnweb library, records, walkthroughs, and settings | Export a ZIP under **Settings → Backup → Local Backup** |
| Move the same backup between devices | Copy the ZIP or use WebDAV / S3 upload and download |
| Migrate from another game manager | **Settings → Backup → Import from Other Platforms** |
