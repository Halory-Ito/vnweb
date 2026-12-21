# WebMCP Tools

## Overview

vnweb includes an AI assistant panel and exposes library operations to the assistant through WebMCP. Users can use natural language in chat to find albums, sync characters or trailers, add games, import walkthroughs, or export quotes.

## Configure a Model Provider

1. Open **AI Assistant → Config** in the top bar.
2. Add a model provider and enter the service address, API key, and model name.
3. Test the connection, save, and select it as the current model.
4. Switch to the **WebMCP** tab to see available tools.

## Built-in Tools

| Tool Name | Purpose |
| --- | --- |
| `add_game_to_library` | Search external sources by name and add the game to the local library |
| `sync_game_characters` | Sync character data for the specified game |
| `sync_game_pv` | Search and sync promotional videos for the specified game |
| `import_game_guide` | Import walkthrough text and link it to the specified game |
| `search_game_ost` | Search soundtrack albums or tracks |
| `import_game_ost` | Import an album or track into the game's OST |
| `export_quotes_xlsx` | Export quotes as XLSX by keyword or date range |

## Workflow

1. Describe the task in chat, e.g. "Find the soundtrack for this game."
2. Tool calls appear as tool run cards; steps that need confirmation show candidates (games, albums, tracks) for selection.
3. Check the game, album, and tracks before confirming.
4. After completion, check the result on the corresponding page (edit tracks on the OST page, verify routes and steps on the walkthrough page, etc.).

## Task Reference

| Task | Steps |
| --- | --- |
| Add a game | Provide the title in chat and check the match before adding |
| Sync characters or trailers | Confirm the game in the library; choose the correct edition when platform candidates appear |
| Import a walkthrough | Attach the walkthrough text, specify the game, and check routes and steps afterward |
| Search and import OST | Search the album, check the edition, then choose the full album or individual tracks |
| Export quotes | Specify keywords or a date range, review the results, and save the spreadsheet |

## Notes

- When the assistant returns multiple candidates, always verify before confirming.
- Before sending screenshots or text attachments, check for personal information you do not want to leave this machine.

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| Connection fails | Check the service address, key, and model name in **Config**, then test again |
| Model enabled but tools are missing | Check tool availability in the **WebMCP** tab |
