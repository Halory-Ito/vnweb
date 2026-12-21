# General Settings

## Overview

**Settings → General** manages app-wide behavior: app name and icon, spoiler protection, play tracking, Magpie, server port, and local network access.

## App Name and Icon

1. Enter the display name under **App Name** (up to 60 characters) and click **Save Name**.
2. Under **App Icon**, click **Select Icon** or **Replace Icon** to choose an image from this PC. Supported formats: PNG, JPG, JPEG, WebP, GIF, SVG, ICO, AVIF, BMP.
3. Use the reset control in the relevant setting to restore defaults.

## Spoiler Protection

1. Turn on **Enable Spoiler Protection** in the **Spoiler Protection** section.
2. Walkthroughs and spoiler-bearing content are collapsed or blurred according to the current route/ending.
3. See [Walkthroughs and Routes](./walkthroughs) for cross-route progress.

## Play Tracking

The tracking setting under **General** provides **Only Track While Game Window Is Active**, preventing time from accumulating while the game is minimized or unfocused. See [Play History](./play-records) for per-game tracking modes.

## Magpie Integration

1. If Magpie is installed, enable **Launch Magpie with Games** in General settings and select the Magpie executable path.
2. To override for a single game, open that game's **Settings** and choose whether Magpie is enabled for it.
3. Save and launch the game from vnweb to verify.

## Server Port and LAN Access

### Port

- The default port is `8999`; valid range is `1024`–`65535`.
- Change it under **Listening Port**; restart the service as prompted after saving.
- The `VNWEB_PORT` (preferred) or `PORT` environment variable overrides the saved port.

### IP Access Control

1. Configure access under **Settings → General → Server Port**.
2. **Allow All Machines = off**: enables the IP allowlist; only listed devices can access. An empty allowlist restricts access to this machine and binds `127.0.0.1`.
3. **Allow All Machines = on**: enables the IP blocklist; listed devices are denied. An empty blocklist allows any device on the network that can reach the service and binds `0.0.0.0`.
4. Both lists are saved independently, and this machine is always allowed.
5. Both lists accept IP addresses, CIDR ranges, and wildcards such as `192.168.1.*`; IPv6 addresses (e.g. `[::1]`) and CIDR ranges are supported.
6. After saving, restart the service as prompted, then open the address shown under **LAN Access Address** from the other device.

## Check for Updates

1. Open **Settings → About** and click **Check for Updates**.
2. If a new version exists, view the release notes and open the release page to download the Windows installer.
3. See [Install the Desktop App](../intro/installation-and-configuration) and [Backup and Restore](./save-backup) for reinstalling or keeping old data.
