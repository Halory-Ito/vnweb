# Where Your Library Lives

vnweb is local-first. The game library, play records, walkthrough progress, quotes, memories, and settings are stored in a local data directory and do not require a remote account.

## Data Directory Resolution

The data directory is resolved in the following priority order:

| Priority | Condition | Data Directory |
| --- | --- | --- |
| 1 | `VNWEB_DATA_DIR` environment variable is set | The path in `VNWEB_DATA_DIR` |
| 2 | A `portable` file or `user-data` directory exists next to the executable (portable mode) | `<install dir>\user-data` |
| 3 | Standard Windows installation | `%APPDATA%\vnweb` |
| 4 | Other platforms | System app data directory; falls back to `<install dir>/user-data` |

On a standard Windows installation, enter `%APPDATA%\vnweb` in File Explorer's address bar to open the data directory.

## Directory Contents

| Path | Description |
| --- | --- |
| `local.db` | SQLite database containing the library, play records, walkthroughs, quotes, memories, and settings |
| `data/settings/general.json` | General settings such as app name, icon, port, and IP lists |
| `data/settings/appearance.json` | Appearance settings such as layout, colors, and startup animation |
| `assets/` | Local assets such as app icons and startup media |
| `logs/desktop-server.log` | Log file of the bundled desktop server |

The database location can be overridden with the `VNWEB_DB_URL` environment variable or the `dbFileName` field in `general.json`. The default is `local.db` inside the data directory.

## Move Your Library

1. On the old PC, open **Settings → Backup → Local Backup** and choose **Export To** to create a ZIP.
2. Copy the ZIP to the new PC and choose **Import From** in the same screen.
3. Restart vnweb for the restore to take effect.
4. Copy the installed games separately and re-check each game's **Executable Path** and **Save Path** in its settings.

After a restore, the listening port, IP access mode, IP allowlist and blocklist, and database path keep the current PC's values and are not overwritten by the backup. See [Backup and Restore](./guide/feats/save-backup) for save backups, remote sync, and migration.
