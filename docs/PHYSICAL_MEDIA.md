# Physical media

Records, CDs and cassettes in the player. Built in 0.4.0.0. How records get their colours is in [VINYL_MATERIALS.md](VINYL_MATERIALS.md), and poster, photobook and booklet in [BOOKLET_AND_RESEARCH.md](BOOKLET_AND_RESEARCH.md). What has been seen working is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## Rules that come first

1. **Playback leads.** The objects read where the music is. The only thing they ever send is "play this song", when the listener clicks one in a printed list. They cannot pause, delay or seek.
2. **Nothing blocks.** Every movement is a spring that can be turned around at any moment. A new press redirects it.
3. **Same album, no show.** Another song of the same album moves the needle, the marks and the lyrics. The record does not come out again.
4. **Nothing invented.** A year, label or credit that the service did not send is left out.

## The parts

| Layer | Where | Job |
|---|---|---|
| Facts | `ui/src/media/release.ts` | One shape for albums, singles and mixes from any service, the format rules, sides and position |
| Design | `palette.ts`, `design.ts`, `finishes.ts` | Four main colours of the cover, which layouts an album gets, and which vinyl finish |
| Pigment | `pressing.ts` | The pattern of each vinyl finish |
| Prints | `paint.ts` | Sleeves, labels, booklet pages, posters, drawn on canvas from facts, colours and the cover |
| Shapes and movement | `objects/` | One file per object. Shapes are made once and shared by every album |
| Light | `objects/shaders.ts` | Reflections on grooves and on CDs |
| Stage | `theater.ts` | One camera, one drawing loop, what was clicked |
| State | `shelf.svelte.ts` | Which album is on, what the listener did with it, loading and cache |
| Stories | `story.ts` | MusicBrainz and Wikipedia |
| Photographs | `photos.ts` | Wikimedia Commons and the Cover Art Archive |
| View | `PhysicalMedia.svelte` | The canvas, and a button for every action |
| Style | `profiles/*/media.ts` | What a profile decides: typeface, needle or not, in front of the cover or half behind it |

A new profile adds a `media.ts`. A new service needs no change here, because `release.ts` reads the shared `Item` and `Page` types. A new format is one more file in `objects/` and a rule in `release.ts`.

## Turning around

Three things are separate: opening the sleeve or case, taking out what is in it, and turning either of them.

| | Its back | What lies in it |
|---|---|---|
| Vinyl | Track list in one of four layouts | Side B, with its own label and gaps. The needle lifts while you hold it |
| CD | Track list | The side that is read: bare metal, with artist, title and year engraved near the middle |
| Cassette | Track list on the back of the case | Side B, with its own label |

A button for each, a drag with mouse or finger, or the arrow keys, with Shift for what lies inside. Turning an open sleeve closes it. A thing that is still inside comes out to be turned. A release with one side says so on the other.

In the code a pose counts half turns, `turned` and `flipped`. An odd number shows the back, and a drag adds a fraction while it lasts.

## Stories

Asked only after the listener agrees, and only when a booklet or sleeve is open. `story.ts` does the work.

1. **Find the release** in MusicBrainz: by the service's link to the artist if there is one, otherwise by name. The title must match, and at least 60% of our songs must be on it. Two artists of one name and no link: nothing is shown.
2. **Rows** come from MusicBrainz as they are: first release, label, where and when it was recorded, who wrote, produced, mixed and played. A studio that is known for one song only is printed with that song.
3. **Paragraphs** come from the English Wikipedia article that MusicBrainz links to, by way of Wikidata. Only paragraphs that name a source are used, only from sections about the making of the music, unchanged and cut at the end of a sentence. The page prints the sources the article names, the licence, and a button opens the article.
4. **Nothing found** says so. Without keys of your own, no AI is involved. With them, see [BOOKLET_AND_RESEARCH.md](BOOKLET_AND_RESEARCH.md).

Wikipedia is a secondary source. We chose it because it can be checked: its text may be reused, and each paragraph points to the interview, review or book behind it. Reading those publications directly would need an agreement with each of them.

Mixes and podcasts show the service's own text only.

## Which format

Settings can force one. "Automatic" uses the first rule that fits:

| Release | Format |
|---|---|
| One item longer than 20 minutes: mixes, broadcasts, podcasts | Cassette |
| Released from 1985 to 2007 | CD |
| Everything else, singles and EPs too | Vinyl |

**These rules are a proposal.** They are one list in `release.ts` and easy to change. The year is the one the service gives, so a remaster can count as new and get vinyl.

## What each object does

| | Vinyl | CD | Cassette |
|---|---|---|---|
| Cover | Gatefold that opens like a book | Jewel case with a clear lid | Upright case with a card |
| Printed by TAORUS | Back in four layouts, spine, inside, label in three designs | Back, inlay, disc in three designs | Labels for side A and B, card, track list inside |
| Comes out | To the side, then onto a slipmat | The case opens by itself and closes again | Same |
| Shows the music | Turns at 33⅓. Needle follows the side. Gaps between songs come from their lengths | Turns, slower than a real one, because a real one is a blur | Reels turn, tape moves from one roll to the other, turns over for side B |
| Extra | Poster that unfolds, photobook, booklet | Booklet, photobook | The same as an insert |

**Solid shapes** since 0.12.0.0. Every object has the thickness of the real one, in proportion.

| | Parts |
|---|---|
| Record | Two faces with a real hole, a rounded edge, the wall of the hole, two labels. The coloured record has a coloured edge |
| Sleeve | Two panels and a spine. The spine turns half as far as the cover, as a fold does |
| Slipmat | A plate with an edge, and the pin |
| CD | Two faces, a clear edge outside and at the hole |
| Jewel case | Tray, lid with clear walls, ribs, inlay, back card with a titled strip on both sides |
| Cassette | Shell with real holes and window, two rolls of tape with depth, hubs with teeth on both sides, a label for each side |
| Cassette case | Tray, smoked walls, titled spine, lid. Deep enough for the cassette, which lies in it |

Sides are split into two halves of about equal length. Services do not tell where the real record was turned.

**The booklet** has cover, art, track list, the service's text, a page or more of lyrics per song, and credits. Songs without lyrics get no page. Timed lyrics are marked while they are sung. "This song" turns to the song that is on.

**Credits** are asked for the song that is on, because services credit songs and not albums. The print names that song.

## Posters and photographs

The first sheet is TAORUS's own poster: the cover, its colours and the names, in one of four fixed layouts. No image is ever made by AI.

The photobook holds photographs from Wikimedia Commons, if the listener agrees. Since 0.15.0.0 it can also search the web, see [BOOKLET_AND_RESEARCH.md](BOOKLET_AND_RESEARCH.md#photographs-from-the-web-since-01500). Without them it shows the album's artwork and says so.

| Question | Decision |
|---|---|
| Why Wikimedia Commons? | It is the one large source we found where every picture states a licence for reuse and its author, and which programs may ask freely. Press photographs have no open source with such rights |
| How is the right artist found? | By the artist's number on the service, as recorded in Wikidata. Otherwise by exact name among musicians, and only if a single one fits. When in doubt there are no photographs |
| How is the right time found? | Only photographs dated within two years of the release. The year is the first release in MusicBrainz, so a remaster keeps the original one. An undated photograph is left out |
| How many? | At most 100 descriptions are read in one request. 5 photographs are in the book. Settings allow 1 to 10 photographs and 10 to 100 candidates |
| What is filtered out? | Videos, logos, signatures, plaques, places, small files, and anything without a clear licence and author. Near copies are found by comparing previews of a few kilobytes |
| When do they load? | Each one only when its page is near, at 1280 pixels |
| Credit | Printed on the page and written below it |

**Scans of the release itself** come from the Cover Art Archive, for exactly the edition that was found: booklet, poster and back. They are the only official pictures we can tie to one release for certain. They are **not free to reuse**, so they are off until the listener switches them on, and each page says that the rights stay with its makers.

**Not used, checked on 2026-12-29:**

| Source | Why not |
|---|---|
| Instagram | [Business Discovery](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-facebook-login/business-discovery) needs the listener's own professional account and a registered app, and gives numbers about posts, not the pictures |
| X | [Every post read costs money](https://docs.x.com/x-api/getting-started/pricing) and needs a secret key, which an open-source app cannot keep |
| Artist and label websites, Pinterest | No common way to ask, and no statement about reuse |

## Memory and storage

| What | Where | Until |
|---|---|---|
| Covers, facts, lyrics, photographs | Memory | The album is no longer among the last ten, or 45 minutes unused, or TAORUS closes |
| Textures | Graphics card | Another album takes over. About 6 on a closed record, fewer than 20 with a booklet |
| Shapes | Graphics card | The player is closed. Shared by all albums |
| Designs: numbers and colours | Disk, only with "Keep each album's design" | "Forget all designs". At most 2,000 albums |
| Pictures | Never written to disk by TAORUS | The web view may keep covers in its own cache, as any browser does |

With "Keep each album's design" on, the design comes from the album's title and artist and is the same on every service. With it off, a new one is drawn when the album has left memory.

**WebP:** the photographs arrive as compressed files and stay compressed in memory until shown, so converting them would cost work and save nothing. TAORUS writes no image files that WebP could shrink.

## Virtual albums

An album made from one long video has a record, CD or cassette like any other. Its cover is the video's picture in its own shape. It has no photobook, no release facts and no lyrics page, because there is no release to look up.

## Speed

- three.js is loaded when the player is first opened, about 150 KB compressed.
- Nothing is drawn while everything is still, the window is hidden, or the music is paused.
- At most about 60 pictures a second. A computer that falls behind gets fewer pixels, not fewer pictures.
- The graphics driver restarts: a new canvas comes by itself, up to four times. Without 3D the flat cover stays, with a button to try again. The music does not notice.
- "Reduce motion": objects are simply in their new place, and nothing turns.

## Open

- TIDAL's image host sends no permission for pages to read its covers, which is why 0.4.0.0 showed them flat. Since 0.5.0.0 the core loads them (`src-tauri/src/web.rs`), only from that one address.
- The cassette insert uses the CD's square pages. A real one is a folded strip.
- Artwork that TIDAL's official rules say must not be altered is altered here. TAORUS is not built on those APIs, but the question belongs to the licence and release discussion.
