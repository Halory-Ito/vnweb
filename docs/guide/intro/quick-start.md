# Quick Start

Prerequisites: vnweb is installed as described in [Install the Desktop App](./installation-and-configuration) and the home screen opens.

## Add Games

vnweb provides four ways to add games.

### Import from a Third-Party Platform

For users who already maintain collections on Bangumi, VNDB, Steam, or YMGal.

1. Open **Settings → Platforms**, enable the platform, and link your account.
2. Click the **Add** button in the top bar and choose to import from a third-party platform.
3. Load the collection from the linked account, select the games to import, and confirm.

### Import from Another Visual Novel Manager

Supports Playnite, Vnite, and PotatoVN.

1. Click the **Add** button in the top bar and choose to import from other platforms.
2. Choose either **Upload Backup File** or **Local Data Directory**; the local directory option is recommended.
3. After parsing, select the games and optional fields (developer, play status, play records, collections, etc.).
4. Review how duplicate matches are handled, then import.

### Local Scan

For games already installed on disk.

1. Open **Scan** in the sidebar and choose **Add Scan Directory**.
2. Select the parent folder that contains your games, such as `D:\Games`.
3. Choose a metadata source. If the list is empty, enable one under **Settings → Platforms**.
4. If every game is a direct subfolder of the selected folder, choose **Hierarchical Scan** with level `0`.
5. Save, start the scan, and review the results in the **Game Library**.

For scan modes, level semantics, and retry behavior, see [Game Library](../feats/game-library).

### Add Individually

For adding a single game or controlling metadata precisely.

1. Click the **Add** button in the top bar and choose manual entry or platform search.
2. Search by name or platform ID, or fill in the game details directly.
3. Check the title, edition, and path before saving.

## Launch and Review Playtime

1. Open the game's details and check **Executable Path** under **Settings**. If it is wrong, click **Select Executable** and choose the `.exe`.
2. Return to the details page and click **Start Game**.
3. After exiting the game normally, open its **Records** tab to see the session duration.
4. For games where vnweb should stop timing manually, click **End Game** in the details page.
5. Library-wide statistics are under **Records** in the top bar; see [Play History](../feats/play-records).

`vnweb start` launches the most recently played game from a terminal, and `vnweb start <title or ID>` launches a specific game. See [Command-Line Tool](./installation-and-configuration#command-line-tool).

## Add Metadata and Back Up

- **Metadata**: On a game's details page, choose **Update Metadata** to match by name or platform ID. See [Game Metadata](../feats/platforms) for sources and credentials.
- **Backup**: Open **Settings → Backup → Local Backup**, choose **Export To** to save a ZIP, or configure WebDAV / S3 sync. See [Backup and Restore](../feats/save-backup).
