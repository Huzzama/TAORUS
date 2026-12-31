# Artist pages

How an artist page fills itself since 0.14.0.0. The rules about whose pictures may be shown did not change.

## In order

| Step | What appears | Waits for |
|---|---|---|
| 1 | The service's own page: name, picture, songs, albums | Only the service |
| 2 | If you opened this artist before: photograph and lettering from last time | Nothing |
| 3 | "Obtaining concert dates…" in the concert part | Nothing |
| 4 | Lettering, photograph, film: each when its own file has arrived | Knowing who the artist is |
| 5 | Dates, "No upcoming dates listed", or "could not be loaded" with **Try again** | The same |

All of 2 to 5 is off until "Artist pictures and concerts from Apple Music" is switched on. Since 0.14.0.0 it works in **all five interfaces**. Before, TIDAL Default and YouTube Music Default left it out.

## Where the six seconds went

The slow part is not a download. It is **finding out who the artist is**.

MusicBrainz takes one question a second. Before, TAORUS asked it first and then the next source, one after the other. Now the slow ways run at the same time, and the first one that is **certain** wins. What counts as certain is the same as before: a link from the service's own artist number, or matching albums. If two artists could be meant, nothing is shown.

## Why concerts have no request of their own

The wish was to load concerts separately, perhaps only when that part is scrolled to. The honest finding: lettering, film address and concerts all stand in **one page** at Apple. A second request would fetch the same page twice. So there is one request, and the concerts only have a state of their own.

What is separate:

| Request | If it fails |
|---|---|
| Who is this artist (MusicBrainz, Wikidata, Apple's search) | The other ways go on. If all fail: the service's page stays, concerts offer "Try again" |
| Apple's page | The same |
| Photograph | Lettering waits for a picture behind it, because it is often white. The written name stays |
| Lettering | The written name stays |
| Film | The photograph stays |
| Concert part of the page cannot be read | Pictures, lettering and film stay. Concerts offer "Try again" |

Tickets are not sold or linked by TAORUS. A date opens its page at Apple Music in your browser.

## Rules for the network

These are in `requests.ts`, `sources.ts`, `artist.svelte.ts` and `web.rs`. The full picture is in [NETWORK_REQUEST_WORKFLOW.md](optimization/NETWORK_REQUEST_WORKFLOW.md).

- The same question is asked once, even if several parts want the answer.
- The page on screen goes before booklets.
- Leaving a page calls off what still waits in line.
- "Busy" answers (429, 503) get a pause that grows. After that the page tries again by itself up to three times, or at once with the button.
- An artist is kept for one day, and whose page it is for 60 days. At most 60 artists.
- Pictures are asked in the size that is shown, not larger. The film plays only while it can be seen.

## State

| | State |
|---|---|
| Every state above in all five interfaces | Seen in Chrome with invented music and a saved copy of a real Apple page |
| Waiting, failing, trying again | Same, with answers that were slowed down or refused on purpose |
| Similar names, matching albums | Automated tests |
| Signed in, with real accounts | **Not tested in this version** |
