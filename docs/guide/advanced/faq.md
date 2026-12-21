# Common Questions

## Scan misses a game

- Make sure you selected the parent folder of the game folder, not the game folder itself.
- Use scan level `0` when each game is a direct subfolder; use level `1` when there is one extra folder in between.
- Check whether the game is in the exclusion list.
- Switch to **Executable Scan** for irregular folder layouts.
- Confirm at least one metadata source is enabled.

See [Game Library](../feats/game-library).

## A game will not launch or playtime is wrong

- Re-select the actual game program in the game's **Settings**; update paths after moving the game to another drive.
- If a launcher exits early, use **By Directory** or **By Process** tracking and enter the real game executable or process name.
- Check **Only Track While Game Window Is Active** under **Settings → General**.
- Open the game's **Records** tab after exiting to verify the session.

See [Play History](../feats/play-records).

## Wrong cover or metadata

- Run **Update Metadata** again in game details, search with the platform entry ID, and check the edition and developer before applying.
- To change only the image, edit the cover, background, icon, or logo in game settings, or use Image Search to pick an image from another source.

See [Game Metadata](../feats/platforms).

## How to see old data on a new PC

1. Export a backup ZIP on the old PC (**Settings → Backup → Local Backup → Export To**).
2. Install vnweb on the new PC and choose **Import From** in the same screen.
3. Restart vnweb.
4. Re-select local executable and save paths for each game.

Machine-specific settings such as the port and IP lists keep the new PC's values. See [Backup and Restore](../feats/save-backup).

## Other devices on the LAN cannot connect

- Confirm the IP rules under **Settings → General → Server Port** allow the device (allowlist/blocklist mode depends on the **Allow All Machines** switch).
- Restart the service as prompted after changing rules.
- Use the address shown under **LAN Access Address** and check that Windows Firewall allows the port (default `8999`).

See [General Settings](../feats/general-settings).

## "No external game database platform enabled"

Enable at least one source (such as VNDB, Bangumi, Steam, or YMGal) under **Settings → Platforms**, then return to [Discover](../feats/discover).
