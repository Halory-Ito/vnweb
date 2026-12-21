# Install the Desktop App

## Requirements

The current desktop installer targets Windows x64. Releases are published on the [vnweb releases page](https://github.com/Halory-Ito/vnweb/releases).

## Installation

1. Open the releases page, expand **Assets**, and download the installer ending in `_x64-setup.exe`.
2. Run the installer and follow the prompts.
3. Launch **vnweb** from the Windows Start menu.
4. Wait for the local server to initialize on first launch.

## Command-Line Tool

The installer adds `vnweb.exe` to the system `PATH`:

| Command | Description |
| --- | --- |
| `vnweb` | Open the desktop app |
| `vnweb --help` | Show all commands |
| `vnweb start [target]` | Launch a game and start tracking. `target` is a game ID or name keyword; omitting it launches the most recently played game |
| `vnweb list game` (alias `ls g`) | List library games. Supports `-p <page>` and `-s <size>`; default page size is 20 |
| `vnweb list collection` (alias `ls c`) | List collections |
| `vnweb list search <keyword>` (alias `ls f`) | Search games by name, alias, or developer |
| `vnweb list open <collection>` (alias `ls o`) | List games in a collection by name or ID |

Pagination values can also follow the keyword or collection name, e.g. `vnweb list search steins 2 20`.

## Data Directory and Portable Mode

The default data directory on Windows is `%APPDATA%\vnweb`. For a portable setup, create a `portable` file next to the executable; data is then stored in `user-data` in the same directory. See [Where Your Library Lives](../../about) for the full resolution rules and directory layout.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `VNWEB_DATA_DIR` | Set the data directory |
| `VNWEB_APP_DIR` | Set the bundled server (`standalone`) directory |
| `VNWEB_NODE_PATH` | Set the `node` executable used to run the bundled server |
| `VNWEB_PORT` / `PORT` | Override the listening port (`VNWEB_PORT` takes precedence) |
| `VNWEB_DB_URL` | Override the database connection string |

## Move to a New PC

1. Export a library ZIP on the old PC as described in [Backup and Restore](../feats/save-backup).
2. Install vnweb on the new PC and choose **Import From** under **Settings → Backup → Local Backup**.
3. Restart vnweb.
4. Copy the game files and, if drive letters or folders changed, open each game's settings to select its executable and save folder again.
