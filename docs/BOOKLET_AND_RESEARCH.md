# Poster, photobook and booklet

What lies in the sleeve or case since 0.14.0.0, and where its words and pictures come from.

| | Vinyl | CD and cassette |
|---|---|---|
| **Poster** | The cover, its colours and names. Unchanged since 0.13 | None |
| **Photobook** | Photographs | Photographs |
| **Booklet** | Album, song, lyrics, credits | The same |

## Photobook

1. If you allow it, photographs of the artist from Wikimedia Commons, dated within two years of the release. If there is none, the nearest years, and the first page says "The photographs show the artist in other years." Author and licence are printed on the page and linked below it.
2. If you allow it, scans of exactly this release from the Cover Art Archive.
3. Otherwise the album's artwork. The first page then says: "This book shows the album's artwork."

Artist photographs are called what they are: photographs from these years. They are not called album photography.

### Photographs from the web, since 0.15.0.0

Off until you switch on "Search the web with Tavily and Gemini". Needs both keys. If it is on, these photographs go first, and Wikimedia Commons fills the places that are left.

- Tavily finds pages with pictures. Gemini picks by number from the text beside them, and sees no picture. TAORUS checks the choice.
- At most two searches for an album, ten candidates for each, and ten photographs in the book.
- Each page names the website and opens it. All rights stay with the owner.
- The addresses are kept for 14 days, an empty answer for one day.

The rules for each picture are in [CHANGES_0.15.0.0.md](CHANGES_0.15.0.0.md#3-photographs-from-the-web-for-the-photobook).

**Why no direct reading of Instagram, X or artists' websites?** Instagram and X want a registered business app or payment, see [PHYSICAL_MEDIA.md](PHYSICAL_MEDIA.md#posters-and-photographs). Websites have no common way to ask. The search service only gives what it has found on public pages.

A photograph is called album photography only when the page's text names the album. **There is no promise** that official photoshoots are found.

A virtual album has no photobook.

## Album and song are two chapters

| | The album | The song that plays |
|---|---|---|
| Holds | Two facts and who made it | One text of one or two paragraphs and who made it |
| Asked | Once for each album | When its turn comes |
| When the next song of the album starts | Stays, nothing is asked | Is replaced |
| Without an album (single) | Left out | The booklet is about the song only |

If nothing can be verified, the booklet says so and has no such page.

In the code: `leaves()` in `paint.ts` puts the pages in order. `tell()` in `shelf.svelte.ts` asks for both chapters at the same time, so neither waits for the other. Who made a record is known before the article about it, so those pages appear first. Neither ever touches playback.

## Where the words come from

### Without any key

MusicBrainz finds the release and names the people. Wikipedia tells the story: `gem()` in `story.ts` reads all passages that name a source, gives points for origin, inspiration and recording, takes points away for reviews, charts and music theory, and prints the best ones **unchanged**, with source and licence.

Its weakness is the reason for the next part: songs without a good article get little or nothing.

### With your own keys: search and writer

Off until you switch on "Write booklet texts from research" and enter a key.

```
album or song
  -> passages from Wikipedia          (always)
  -> Tavily finds up to 6 web pages   (only with a Tavily key)
  -> Gemini writes from these texts   (needs a Gemini key)
  -> TAORUS checks every text         (what fails is thrown away)
  -> kept on your computer for 90 days
```

**The check.** A language model can invent things and sound sure. So for each text it has to copy a passage from a source word for word. TAORUS searches for that passage in the source. If it is not there, the text is not shown. The same happens when a text holds a number or a name that no source has. This lowers the risk a lot. It cannot prove that a sentence means exactly what the source meant, so each page names its sources and opens them.

**What is sent:** artist, album, song, year and the passages to read. Nothing from your music accounts.

**Where the keys are:** in the vault of the operating system (Windows Credential Manager, macOS Keychain, Secret Service on Linux). The interface can put one there or remove it, and is only told whether there is one. They are not in settings, logs or reports.

### Which services, and why

Checked on 2026-12-31.

| Option | Decision | Reason |
|---|---|---|
| Google's AI overview, or the Gemini website | No | Meant for people, not for programs |
| Gemini with its own Google Search ("grounding") | No | The [terms](https://ai.google.dev/gemini-api/terms) forbid keeping or changing the results and ask to show Google's search suggestions. A booklet that is kept breaks that |
| **Gemini without its search** | **Yes, as writer** | Official API. `gemini-3.5-flash-lite` has a [free plan](https://ai.google.dev/gemini-api/docs/pricing). On it, Google may use what is sent to improve its products. People in the EEA, Switzerland and the UK need the paid plan. For adults only |
| **Tavily** | **Yes, for searching, optional** | Made for programs. [1,000 searches a month free](https://docs.tavily.com/guides/api-credits), no card. Returns the text of the page |
| Brave Search | No | Asks for a credit card, and keeping results needs another plan |

`find()` and `write()` in `src-tauri/src/research.rs` are the only two functions that know these services. Another one can take their place without a change elsewhere.

## State

| | State |
|---|---|
| Pages, order, song change, missing texts, sources | Tested automatically, and seen in all five interfaces with invented music |
| Choice of Wikipedia passages | Tried on 9 real articles. Mostly good. Some albums only get one short fact |
| The check of written texts | Tested automatically with good and with invented answers |
| Search and writer with real keys | **Not tested.** We have no keys and made none |
| Photographs from the web | Tested with invented answers, seen in the book. **Not tested with real keys** |
| A sure source of official photoshoots | **Not implemented**, none was found |
