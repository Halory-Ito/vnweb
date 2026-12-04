# Backup and Restore

## Why Saves and the Library Have Separate Backups

A small game save can hold dozens of hours of progress. The library contains a different kind of effort: collections, checked walkthrough steps, quotes, and memories. Save backups and library backups let you protect the parts you need for each task.

Before reinstalling one game, verify that its save folder has a copy. When moving PCs, export the library, transfer the games and saves, then verify drive letters after restoring. For repeated transfers between devices, WebDAV or S3 can carry the backup. Check its date and restoration scope before downloading so you do not replace recent work with an older copy.

## Back Up Game Saves Automatically

1. Open **Settings → Backup → Game Saves**, enable save backups, and select a backup folder.
2. In each game's settings, set **Save Path** to the folder where that game writes its progress.
3. Launch the game through vnweb, exit normally, and check the backup folder for a copy.

## Export or Restore Your Library

Review the included items in **Settings → Backup**. Under **Local Backup**, choose **Export To** and save the ZIP. Before restoring an older copy, export your current library. Choose **Import From** and select the ZIP. When the backup is ready, restart vnweb and return to the backup page to check the result. The listening port, IP access mode, both IP lists, and database path follow this device's configuration.

## Sync to Another Device

In sync settings, choose WebDAV or S3, enter the address and credentials from your provider, save, and test the connection. On the source device, preview the categories and size before uploading. Connect the other device to the same location, check the remote backup date, and download to restore.

1. Under **Settings → Backup → Sync Server**, add or open a connection. For WebDAV, enter the server address, username, and password. For S3, enter the endpoint, bucket, region, and access credentials. Change path style only if your provider requires it.
2. Test and save the connection. On the source device choose **Upload Now**, review the categories and size, and confirm the upload.
3. Connect the other device to the same location and check the date and categories in the download preview. Download the backup, then restart vnweb to apply it.

## Choose the Right Backup

| What you want to keep                                  | What to use                                                     |
| ------------------------------------------------------ | --------------------------------------------------------------- |
| The save files a game writes                           | Settings → Backup → Game Saves, then set that game's save path. |
| The vnweb library, history, walkthroughs, and settings | Export a ZIP under Settings → Backup → Local Backup.            |
| Carry a backup to another device                       | Copy the ZIP or upload and download it through WebDAV or S3.    |
| Move data from a different game manager                | Settings → Backup → Import from Other Platforms.                |

## Move from Playnite, Vnite, or PotatoVN

1. Prepare the source export. Open **Settings → Backup → Import from Other Platforms** and choose **Import** for that source.
2. Select the file, review the preview, and choose whether to bring over play records, collections, or other offered items.
3. Check duplicate matches and how each should be handled. Run the import, then verify the new titles and their play history.
4. If your games are installed elsewhere on this PC, set their executable and save folders again in game settings.
