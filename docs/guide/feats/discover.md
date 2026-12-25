# Discover Games

## Overview

The **Discover** page browses and searches external game databases. Entries can be imported into the local library or linked to an existing local game.

## Prerequisites

Enable at least one external game database platform under **Settings → Platforms**:

| Platform | Description                       |
| -------- | --------------------------------- |
| VNDB     | Visual novel database             |
| Bangumi  | Bangumi anime/game entry database |
| Steam    | Steam store entries               |
| YMGal    | YMGal galgame database            |

When no platform is enabled, the page links to platform settings.

## Search and Filter

1. Open **Discover** in the sidebar and choose a platform in the top-left of the toolbar.
2. Click the toolbar search icon, then enter a keyword, or browse the rankings directly. The field collapses back to the icon when it loses focus with an empty keyword.
3. The toolbar **Filter** icon opens the filter panel. Options differ by platform:

| Platform | Sort Options                                                                      | Main Filters                                                                                                             |
| -------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| VNDB     | Rating rank, popularity, recently released, title (plus relevance with a keyword) | Tags, release date range, rating range, minimum votes, language, original language, platform, length, development status |
| Bangumi  | Rank, score, popularity                                                           | Tags, meta tags, date range, rating range, rank range                                                                    |
| Steam    | Top sellers, top rated, new releases                                              | Tags, language, platform, minimum reviews, discounted, free only                                                         |
| YMGal    | Latest entries                                                                    | Language                                                                                                                 |

4. The display-mode button on the right shows the current mode icon and toggles on click. Cover mode shows artwork; no-image mode hides covers and shows text only.
5. Results load incrementally; scroll down to load more.

## Details and Import

1. Click a card to open the detail dialog with cover, rank, rating, release date, developer, tags, platforms, and summary, plus a link to the external site.
2. Import actions at the bottom:
   - **Import as New Game**: create a local entry and write metadata from the external entry.
   - **Bind to Existing Game**: search the local library and link the entry to an existing game.
3. Entries already in the library show a linked status and open the corresponding game instead of importing again.

After importing, set the executable path in the game's **Settings**.
