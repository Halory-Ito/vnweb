<a id="readme-top"></a>

<div align="center">
  <a href="https://github.com/Halory-Ito/vnweb">
    <img src="app/icon.png" alt="vnweb" width="84" height="84" />
  </a>

  <h1>vnweb</h1>

  <p>A self-hosted web hub for visual novels and local PC games — Library · Launcher · Media Organizer</p>

  <p><a href="./README.md">简体中文</a> · <strong>English</strong></p>

  <p>
    <a href="https://github.com/Halory-Ito/vnweb/stargazers"><img src="https://img.shields.io/github/stars/Halory-Ito/vnweb?style=flat-square" alt="Stars" /></a>
    <a href="https://github.com/Halory-Ito/vnweb/network/members"><img src="https://img.shields.io/github/forks/Halory-Ito/vnweb?style=flat-square" alt="Forks" /></a>
    <a href="https://github.com/Halory-Ito/vnweb/issues"><img src="https://img.shields.io/github/issues/Halory-Ito/vnweb?style=flat-square" alt="Issues" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square" alt="AGPL-3.0 License" /></a>
  </p>

  <p>
    <strong><a href="https://vnweb.up.railway.app/">Live Demo</a></strong> · <a href="https://github.com/Halory-Ito/vnweb/releases/latest">Download Desktop App</a> ·
    <a href="#features">Features</a> ·
    <a href="#ai-assistant-and-webmcp">AI Assistant</a> ·
    <a href="https://vnweb.pages.dev/">Docs</a> ·
    <a href="#qq-community">QQ Community</a> ·
    <a href="https://github.com/Halory-Ito/vnweb/issues/new">Issues</a>
  </p>
</div>

vnweb is an open-source, local-first library for visual novels and single-player games. It keeps your games, characters, CGs, soundtracks, guides, and play history in one place, and your data stays on your own device. Install the Windows desktop app or self-host the web version.

## Features

Press **Ctrl + K** to open the command palette. Search games, characters, journals, guides, soundtracks, and quotes at once, resume your last game, or let vnweb pick one at random.

### Library and import

- **Library** · Folder, list, grid, and hybrid layouts, organized by developer, tag, rating, and play status. Collections, batch editing, and duplicate merging are built in, and panel widths and scroll positions are remembered.
- **Discovery** · Switch between VNDB, Bangumi, Steam, and YMGal to browse top-rated, popular, and recently released titles. Add a new entry or link it to a game already in your library. Duplicate links are blocked.
- **Local scanning** · Browse folders level by level, scan only the subfolders you select, and set exclusion rules. Scan results are previewed before you confirm the import of games and characters. Failed items can be renamed or given a platform ID and retried one by one. When no metadata matches, import the game from its local executable.
- **Import from other apps** · Read data from Playnite, Vnite, and PotatoVN. Preview duplicates, choose whether to bring over play records, images, collections, journals, and characters, and decide which side wins for each duplicate game.
- **Metadata and artwork** · Fill in game details from several sources and choose which fields to update. Search 14 image sources for covers, backgrounds, icons, and logos with paging, filters, and sorting by image type. Compare covers across VNDB releases.
- **Platform switches** · Turn each source on or off by feature in Settings → Platforms. Public sources are on by default, sources that need keys are off by default, and disabled sources disappear from the interface.

### Launching and tracking

- **Launch and playtime** · Launch games on Windows and track playtime by file, directory, or process. Count only the time a game window is in the foreground. Sessions interrupted by a crash are recovered from checkpoints, excluding offline time.
- **Magpie** · Start Magpie alongside a game, or follow, enable, or disable it per title.
- **Saves** · Back up saves when a game exits, keep a version history, and snapshot the current save before restoring.
- **Status and rating sync** · Publish play status and your rating to Bangumi and VNDB, with custom status mappings and indicator colors.
- **Durations and achievements** · See average completion times from HowLongToBeat and Steam, sync Steam playtime, and view Steam achievements with global unlock rates.

### Game details

Overview, characters, CGs, screenshots, trailers, soundtracks, journals, quotes, guides, achievements, and real-world locations live in tabs on one page.

- **Cover effects** · Box art and parallax covers with a smooth transition into the detail page.
- **CGs and screenshots** · A full-screen curved CG gallery you can drag, scroll, or navigate with the keyboard. Or point to a local screenshot folder, match it to games automatically, and browse in the image viewer.
- **Real-world locations** · Link a Bangumi entry to see Anitabi locations and scene images, and switch between the built-in map and Anitabi's original map.

### Characters, quotes, and guides

- **Characters** · Import in bulk from Bangumi, VNDB, or YMGal and either merge characters with the same name or replace them. Subscribe to birthdays to see a countdown on the dashboard and a reminder on the day.
- **CG manager** · Drag and drop files, import a local folder, search online, or add links. Sort into categories, manage in batches, and set a CG as a game cover or app background in one click.
- **Quotes** · Save dialogue with its speaker and copy it with a click. Export to XLSX by game, or import XLSX: duplicates are skipped and unmatched rows are reported by row number.
- **Journals** · Write MDX play diaries with images, frontmatter, custom metadata, and a table of contents. Link soundtrack tracks that start playing when the journal opens.
- **Guides** · Track progress by route, ending, and step, and reorder routes and endings by dragging. Import JSON and export to a file or the clipboard.

### Soundtracks and videos

- **Record shelf** · Import albums from NetEase Cloud Music or KHInsider, or import a NetEase user's playlists. Upload local audio with automatic `.lrc` matching, or build a custom album from tracks across albums. Albums don't have to be linked to a game.
- **Player** · Mini, floating, and full-screen immersive players with synchronized lyrics in the top bar and a play queue. Choose Meting or Enhanced API for NetEase playback.
- **Trailers** · Find trailers by game title, Steam AppID, or store URL, or upload local videos. Organize them with custom categories and play them from a game's detail page.
- **Video parsing** · After installing yt-dlp and FFmpeg on demand, parse Bilibili and YouTube links, pick a quality, download MP4, and load danmaku or live chat replay.

### Records and fun

- **Dashboard** · Play overview, daily and yearly goals, a monthly heatmap, today's character birthdays, and "On this day".
- **Stats and reports** · Review totals, session length distribution, and rankings. Export weekly, monthly, and yearly report posters, or export your tracked sessions.
- **Timeline** · Browse sessions, completions, library additions, and status changes by date in horizontal or vertical mode. The background follows the seasons or the current game as you scroll.
- **Nine-cover collage** · Pick nine games, customize titles, ratio, and spacing, and export a PNG.
- **Tier list** · Drag games into five tiers, reorder within a tier, undo changes, choose which games to rank, and export a PNG.
- **Game awards** · Explore winners, podiums, and full rankings by year and award, and see which winners are already in your library.

### Appearance and data

- **Personalization** · Customize fonts and sizes, theme colors, card and button backgrounds, opacity, and blur, and backgrounds from a local upload or your CG library, with seasonal backgrounds for the timeline. Change the app name and icon, set a startup animation, use the native title bar, and customize empty states.
- **Privacy** · Spoiler protection blurs descriptions and tags, and NSFW content can be hidden in one click.
- **Backup and sync** · Export local backups as ZIP, or sync through WebDAV or S3. Choose which content categories to include, preview totals before uploading or downloading, and follow transfer progress.
- **Access control** · Listens on the local machine by default, shows LAN addresses, and restricts access with IP allowlists or blocklists.
- **Run it your way** · Windows desktop app, command line, Docker, or plain Node.js.

## AI Assistant and WebMCP

Connect an OpenAI-compatible service to chat with streaming replies and collapsible reasoning, and attach images or text files, including pasted screenshots. The assistant calls vnweb through WebMCP and renders candidates as interactive cards. Your selections are sent back so it can continue.

For example, to fill in a game's soundtrack, ask the assistant to search for albums, then choose a whole album or specific tracks from the candidate cards in the chat.

<details>
<summary>WebMCP tools</summary>

| Tool                   | Description                                                                                    |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `add_game_to_library`  | Search by title and add a game with SteamGridDB covers, backgrounds, icons, and logos          |
| `sync_game_characters` | Sync character profiles and portraits via bound external sources or IDs                        |
| `sync_game_pv`         | Sync Steam trailers, or render selectable candidate cards when no Steam AppID is bound         |
| `search_game_ost`      | Search OST albums on khinsider / NetEase Cloud Music with multi-select candidate cards         |
| `import_game_ost`      | Import selected OST albums in full or by chosen tracks (skips existing album names by default) |
| `import_game_guide`    | Parse uploaded guide text into structured JSON and import it into a target game                |
| `export_quotes_xlsx`   | Filter quotes by keyword or creation date and export them to XLSX                              |

</details>

## QQ Community

Join the group to talk about vnweb and visual novels. Search for group number **1055570982** in QQ or scan the QR code below. Click the image to open it at full size.

<details>
<summary>Show QQ group QR code</summary>

<a href="./images/qq-group.jpg">
  <img src="./images/qq-group.jpg" alt="QR code for the VNWeb QQ group (1055570982)" width="240" />
</a>

</details>

## Contributing

Contributions are welcome: Fork → create a feature branch → commit your changes → open a Pull Request. Before submitting, run `npm run lint && npm run fmt:check && npm run build`.

## License

Licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE). See [LICENSE](./LICENSE) for details.

## Acknowledgments

Powered by metadata and guide sources from [VNDB](https://vndb.org/), [Bangumi](https://bgm.tv/), [Steam](https://store.steampowered.com/), [YMGal](https://www.ymgal.games/), [SteamGridDB](https://www.steamgriddb.com/), [HowLongToBeat](https://howlongtobeat.com/), [Anitabi](https://www.anitabi.cn/), and [yjgalgame](https://www.yjgalgame.com/), alongside open-source tools including [Next.js](https://nextjs.org/), [React](https://react.dev/), [shadcn/ui](https://ui.shadcn.com/), and [Drizzle ORM](https://orm.drizzle.team/).

<p align="right">(<a href="#readme-top">Back to top</a>)</p>
