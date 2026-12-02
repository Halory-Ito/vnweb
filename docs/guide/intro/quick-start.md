# Quick Start

Open **vnweb** from the Windows Start menu. If you haven't installed it yet, follow the [desktop installation steps](./installation-and-configuration#desktop-app).

## Add Games

### Import from a Third-Party Platform

1. Open **Settings → Platforms**, choose a platform you already use (such as VNDB), and link your account.
2. Click the **Add** button in the top bar and choose **Import from a Third Party**.
3. Load the game list from your linked account and select the games you want to import.

### Import from Another Visual Novel Manager

1. Click the **Add** button in the top bar and choose **Import from Other Platforms**.
2. Choose either **Upload Backup File** or **Local Data Directory**—the latter is recommended.
3. After the data is parsed, select the games you want to import.

### Local Scan

1. Open **Scan** in the sidebar and select **Add Scan Directory**.
2. Click the folder icon and select the parent folder that contains your games, such as `D:\Games`.
3. Choose a metadata source. If the list is empty, enable one under [Platform Settings](../feats/platforms#connect-a-platform).
4. If each game has its own folder directly under the selected folder, choose **Hierarchical Scan** and set the scan level to `0`. Save the directory, run the scan, and open the **Game Library** to see the results.

To add a single game manually or scan a different folder layout, see [Scanning and Game Library](../feats/game-library).

### Add Individually

As the name suggests, search for and add one game at a time by keyword or platform ID. This is usually only needed later on—in most cases, the first method is enough.

## Launch and Review Playtime

1. Open a game's detail page and check its **Executable Path** under **Settings**. Use the file picker if you need to select a different `.exe`.
2. Return to the detail page and click **Start Game**. After you exit the game, open its **Records** tab to see the session duration.
3. For library-wide statistics, open **Records** in the top bar. See [Launching and Play Records](../feats/play-records) for more options.

> After installation, `vnweb.exe` is added to your system `PATH`. You can run `vnweb start` to quickly launch the last played game, or run `vnweb --help` for more commands.

## Add Metadata and Back Up

- **Metadata** Use **Update Metadata** on a game's detail page and match it by name or platform ID. See [Platform Integrations](../feats/platforms) for metadata and artwork sources.
- **Backup** Open **Settings → Backup → Local Backup**, choose **Export To**, and select where to save the ZIP in the system dialog, or connect WebDAV / S3 for remote sync. See [Backup, Restore, and Sync](../feats/save-backup).
