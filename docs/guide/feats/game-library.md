# Game Library

## Overview

The library manages games as entries: executable paths, play status, ratings, collection membership, and artwork such as covers, backgrounds, icons, and logos. Entries can come from local scanning, manual entry, or third-party platform imports.

## Scan a Folder

### Add a Scan Directory

1. Open **Scan** in the sidebar and choose **Add Scan Directory**.
2. Select the parent folder that contains multiple games, such as `D:\Games`.
3. Choose a metadata source. Sources must be enabled under **Settings → Platforms**.
4. Select a scan mode based on the folder layout:

| Mode              | Use Case                                            | Parameters                                                                                                          |
| ----------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Hierarchical Scan | Games are stored in subfolders at a fixed depth     | Level `0`: each game is directly under the selected folder; level `1`: one extra publisher/series folder in between |
| Executable Scan   | Folder depths vary or install layouts are irregular | Finds executables inside the selected tree to identify games                                                        |

5. Add folders to exclude, such as caches, tool directories, or separately managed titles.
6. Save and start the scan, then review new entries in the **Game Library**.

### Review Scan Results

1. Open the directory under **Scan** to see successful and failed entries.
2. If uninstallers, configuration tools, or unrelated folders were imported, edit the scan configuration, add exclusions, and scan again.
3. For individual failures, open the failure list to check the reason, fix the cause, and retry those items. Games already imported remain available.
4. Scanning and metadata matching are separate operations. If a match is wrong, verify the executable in game details, then update metadata from the context menu.

## Add One Game

1. Open the library's add menu and choose one of the following:
   - **Manual entry**: enter the title and details directly.
   - **Search by name or platform ID**: pick an entry from an enabled platform source.
   - **Import from a third-party platform**: read collections from a linked account (Bangumi, VNDB, YMGal, Steam).
2. Check the title, edition, and executable path before saving.
3. In the new entry's **Settings**, select the program on this PC. Update the path here if the game folder moves.

## Organize and Filter

- **Search**: in grid layout, click the toolbar search icon, then find games by name, alias, or developer. The field collapses back to the icon when it loses focus with an empty keyword.
- **Filter**: click the toolbar filter icon to filter by play status, developer, collection, and related fields.
- **Collections**: right-click a game in the library sidebar to open the collection menu and pick an existing collection or create one (e.g. "Play This Year"). A game can belong to multiple collections.
- **Layout**: switch among folders, list, grid, and mixed views. Lists suit browsing by name; grids highlight covers.
- **Grouping**: group games by developer.
- **Sorting**: click the toolbar sort icon to sort by name, rating, playtime, last launch time, and more.

## Play Status and Rating

1. Open game details, click the **Play Status** card, and choose a status such as Want to Play, Playing, or Completed.
2. Click **My Rating** to rate the game.
3. Play status is used as a library filter; ratings are used for sorting and reflected in play statistics and reports.
4. Status names and colors can be customized under **Settings → Appearance**.

## Cover, Background, Icon, and Logo

1. Open the game's **Settings** and locate the image field to change.
2. Image sources:
   - Import from a local file
   - Paste an image URL
   - Import from the clipboard
   - Use **Image Search** to search configured image sources (such as SteamGridDB) by keyword, with an NSFW filter
3. Return to game details and check how the artwork displays.

## Bulk Update Metadata

1. In the library, open **Update Metadata** and choose **Bulk Update**.
2. Select the games and data source.
3. Run the update and review the updated, skipped, and failed counts.
4. Fix mismatched entries individually with the metadata update dialog.

## Merge Duplicate Entries

Duplicate entries can result from scanning or repeated imports:

1. Multi-select the entries to merge in the library.
2. Choose **Merge** and select the target game to keep.
3. Confirm; source entries are merged into the target and removed from the library. At least two games are required.

## Game Details

The details page provides launch controls, settings, metadata, and all content tabs. See [Game Details](./game-details).
