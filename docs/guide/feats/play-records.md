# Play History

## Overview

Play history handles launching, session tracking, statistics, and report exports. Timing starts when a game launches and ends when the game exits normally or is stopped manually.

![Game details with Start Game, Settings, and the Records tab](/overview.png)

## Record a Session

1. Select the executable in the game's **Settings**.
2. Return to game details and click **Start Game**. **Start Game** and **Settings** appear below the title.
3. After exiting normally, open the game's **Records** tab to check the duration.
4. Click **End Game** in game details to stop tracking manually.

If timing stops right after a launcher exits, adjust the tracking target as described below.

## Tracking Modes

Open the game's **Settings**, verify **Executable Path**, then configure **Tracking Mode** and **Tracking Target**:

| Mode | What to Enter | When to Use |
| --- | --- | --- |
| By File (`file`) | Path to the main game executable | A single fixed executable |
| By Directory (`directory`) | Folder containing the game executables | Multiple entries in a dedicated folder, or launcher and game in one folder; common helper processes such as uninstallers and crash handlers are ignored |
| By Process (`process`) | Process name such as `Game.exe`; separate multiple names with commas | Launchers exit quickly and timing must follow the real game process |

Save, launch the game once, exit normally, and verify the duration in **Records**.

**Settings → General** provides **Only Track While Game Window Is Active**.

## Statistics Pages

| Page | Content |
| --- | --- |
| Overview | Game count, total playtime, play days, session count, character count, OST count, PV count, quote count, session duration and time-of-day distribution charts, and rankings by playtime and rating |
| Week / Month / Year | Play days, playtime, session counts, and rankings for the period, with trend charts; the yearly report highlights the main games of the year |
| Timeline | Play sessions, status changes, and library additions by date; see [Timeline and Fun Records](./record-fun) |
| Export Report | Generate a yearly or summary poster as PNG |
| Data | Review local static asset usage and clean up unused assets |
| Fun | Game Collage, Game Awards, Tier List; see [Timeline and Fun Records](./record-fun) |

The **Records** tab in game details covers one game; **Records** in the top bar covers the whole library.

## Export a Report

1. Open **Records → Export Report**.
2. Choose the year and included content.
3. Select one of 6 templates: Classic Black & Gold, Aurora Glass, Movie Ticket, Cyber Terminal, Japanese Editorial, Stardust Album.
4. Set the poster aspect ratio, number of games, displayed fields (playtime, rating, developer, genres, etc.), and custom subtitle.
5. Preview and save the PNG (exported at 2x resolution).

Templates also expose style options such as accent colors and decorative toggles.

## Data Cleanup

1. Open **Records → Data** to view local storage usage and image breakdown.
2. Click **Rescan Local Assets** to refresh statistics.
3. Click **Clean Unused**, review the confirmation dialog, and confirm to remove unused static assets.

## Home and Goals

Set and view the daily playtime and yearly completion goals on the [Home Dashboard](./dashboard).
