# Videos and Soundtracks

## Overview

PV, OST, and CG are stored per game and each has a global page for cross-game management.

| Type | Purpose | Global Entry |
| --- | --- | --- |
| PV | Trailers, opening videos, and promotional videos | **PV** in the sidebar |
| OST | Album and track search, import, playback, and management | **OST** in the sidebar |
| CG | Image collections grouped by game and category | **CG** in the sidebar |
| Capture | Capture the local screen or a window | **Capture** in the sidebar |

## PV

### Add a Trailer

1. Open **PV**, add an entry, choose the game, and enter a title.
2. Choose the source:
   - Paste a Bilibili or YouTube link or a direct video URL
   - Use **Upload Local Video** for a local file
   - Use video search to find a video
3. Save and click the entry to play.
4. If embedded playback fails, click **Open Original Link**.

PV playback uses the built-in player rather than the official Bilibili or YouTube players. The page also provides category management and danmaku-related settings.

## OST

### Add an Album

1. In **OST**, choose **Add OST** and link a game.
2. Search by album name, check the track list, and save.
3. If a translated title returns nothing, try the original name or a NetEase Music album ID.
4. You can also choose **User playlists** or **Collected albums**, enter a NetEase user ID, and import from that list. Leave the ID empty to use the account from platform Cookie settings. Collected albums require a valid Cookie.
5. The same NetEase album or playlist ID cannot be imported twice.
6. Audio sources are configured under **Settings → Platforms** (Meting, Enhanced, etc.).

### Play and Organize

- Open an album and click a track to play.
- The global player supports the queue, playback modes, and lyrics.
- The album toolbar provides search, **Reset**, **Add from Other OST**, and **Add Song**. The last three are icon-only buttons; hover to see the name.
- Use **Add Song** in the album to add a track manually with a title, audio URL or local audio file, and lyrics. For multiple files and matching lyrics by the same filename, use **Local Import** on the game details page.
- The game details **OST** tab lists albums and tracks. Track rows also support play, lyrics, and download.
- Batch import and track conversion are available.

### Download a Track

1. Open the album, or open the game's **OST** tab and enter an album.
2. Hover a track row and click the download icon. Tracks without an audio URL do not show this button.
3. The dialog first checks which qualities the track can actually provide and lists only those options. It defaults to the quality set in platform settings; if that quality is unavailable, it selects the highest remaining option.
4. Change the filename if needed, choose a quality, and click **Start Download**.
5. If quality detection fails, click **Reload Qualities** and try again.

| Source | Available qualities |
| --- | --- |
| NetEase Enhanced | Qualities this track actually supports, such as Standard, Extra High, Lossless, Hi-Res, High-definition Audio, Surround, Master, and Immersive Surround |
| Meting | Qualities this track can actually provide. NetEase tracks list Standard, Extra High, Lossless, and similar options when Enhanced is available; otherwise only distinct returned bitrates such as 128 / 192 / 320 kbps, plus lossless when the source actually provides it |
| Local file or direct audio URL | Original quality |

If Enhanced is unavailable, NetEase tracks fall back to Meting bitrates. If Meting is also unavailable, the original stream is saved. A quality that is silently downgraded to a lower one is omitted from the list.

The saved file uses the actual audio format, for example `.flac` for lossless. Chinese titles are kept in the filename. MP3 files receive ID3 tags; FLAC files receive Vorbis comments and a cover image. Tags include title, artist, album, track number, lyrics, and album cover. Other formats are saved as the original audio. Lyrics come from the stored lyric text or file first, then from the audio source. The album cover is used first.

### Local Import

1. Open the game's **OST** tab and choose **Local Import**.
2. Select audio files and existing LRC lyric files together.
3. Play one track afterward to check that titles and lyrics match.

## CG

### Import CG

In the game's CG folder, click **Import CG** and choose a source:

| Method | Description |
| --- | --- |
| Local Upload | Pick image files from this PC |
| Folder Import | Import an existing folder of organized images |
| Online Search | Pick images from search results |
| Image URL | Enter an image URL directly |

### Browse and Manage

1. Open **CG** in the sidebar to see game folders that already have CG. Search by game name, CG name, or category; scroll to the bottom to load more. The folder grid adjusts to the page width.
2. Filter by category or change the sort order after importing.
3. Click a thumbnail to open the gallery; use the arrows or start the slideshow.
4. Use **Batch Management** to multi-select and organize images together.

## Window Capture

A minimized game moves offscreen to keep rendering. In window mode, the first swipe or tap restores the window to the foreground and uses the PC mouse. Clicks are cancelled if another window covers the target.

Under **Capture settings**, enter a button name, press the keys together or use the key picker to add them individually, then select **Add**. For example, select Win, Shift and A for a single three-key button. The list starts empty and is saved locally. Start sharing to display the buttons in the viewer toolbar. Scroll horizontally to access more buttons, including in fullscreen.

Enable mouse control on the Windows host. Tapping a button sends one short press. Window mode focuses the target window. Desktop and screen modes send keys to the current foreground application. Viewers can trigger only the buttons configured by the host for this session.

Choose a source in **Capture settings**. **Start capture** launches a library game and captures its main window in game mode, opens a picker for running windows in window mode, or lets you choose a display in screen mode. Settings are saved locally in this browser or desktop app. Restore defaults selects the game window, original resolution, 15 FPS, high quality, mouse control on, manual sharing and audio off.

Resolution presets cap dimensions without upscaling. Original quality uses the highest JPEG setting and reduces it if a frame exceeds 8 MiB. Actual frame rate depends on capture, encoding and network speed. Automatic sharing starts once per capture and respects a manual stop.

For Magpie, select **Entire screen** and hide the system cursor, start capture or use a game shortcut, choose the display and activate scaling in the game. Native Windows capture maps touches to the selected display. Hiding the system cursor avoids duplicating the pointer drawn by Magpie. The whole display remains visible after scaling ends.

On the Windows host, use **Add game shortcut** to select games from the library. Square shortcuts are stored in `data/settings/capture-shortcuts.json` under the local data directory. Existing browser shortcuts are imported on first load. Shortcuts launch the game and capture its window in window modes or open the display picker in screen modes. Enter the executable path if prompted. Removing a shortcut keeps the game in the library. Stopping capture leaves the game running.

While waiting for the first frame, select the open game window manually or use the system display picker for screen capture. After a timeout, use the manual steps below without relaunching the game.

1. Open **Capture** in the sidebar.
2. Choose a specific window or entire display in **Capture settings**, then click **Start capture** and select the source.
   For a single window, enable **Hide title bar** to crop the preview and shared stream. Adjust the detected height in pixels if needed. The fallback is 32 px.
3. To let devices on the local network watch, click **Share on LAN** and send them the generated address.
   On Windows, select **Share system audio** after starting LAN sharing. Viewers can tap the speaker to listen or mute. The stream includes all apps on the default playback device, excludes microphone input, and is never saved to disk. Stop audio sharing to continue with video only.
4. Select the fullscreen icon to fit the entire image to the screen. Select it again to exit. Toggle mouse control with the pointer icon. Pinch to zoom or move two fingers together to pan.
   Windows shares started from localhost enable mouse control by default for anyone with the link. Single-window capture maps touches to the window by default. Select a target if the title is ambiguous. For a single window, **Map to desktop** uses the entire virtual desktop, so coordinates may differ on multiple monitors. Tap to left-click, tap twice at the same location within 280 ms to double-click, hold for 550 ms to right-click once, or slide to move the pointer. Enable this only on trusted networks. Select **Disable mouse control** to revoke access.
5. Click **Stop sharing** and **Stop capture**, or stop sharing from the system sharing bar.

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| A video does not play in vnweb | Click **Open Original Link** to check the source site, or switch to a local video file |
| Soundtrack search returns nothing | Retry with the original album title; when there are many results, compare edition and track list |
| NetEase playlists cannot be loaded | Enter a user ID, or configure MUSIC_U / NetEase Cookie in platform settings and retry |
| Window capture cannot start | Allow screen sharing, then pick a screen or window in the system picker |
| Imported tracks do not play | Check audio source settings in platform settings and try a known-working track |
| A manually added song does not play | Verify the audio URL; lyrics can come from an LRC file or pasted text |
| A track download fails | Confirm the track has an audio URL, then check Meting or Enhanced in platform settings. Start the local SDK first if that mode is selected. If Enhanced is unavailable, download falls back to Meting or the original quality |
| The download dialog has no higher qualities | The list shows only qualities this track can actually provide. If Meting downgrades a higher bitrate, that option is omitted. If Enhanced is unavailable, NetEase tracks usually keep only the bitrates that actually come back |
| The downloaded file has no lyrics or cover | Confirm the track has saved lyrics and the album has a cover. Only MP3 and FLAC receive tags; other formats are saved as the original audio |
