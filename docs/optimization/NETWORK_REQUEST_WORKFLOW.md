# How TAORUS asks for things

State of 2026-12-30, version **0.12.5.0**, read from the code. What the brief asked for each workflow is answered below; what is weak is marked **Weak**.

## Two very different ways

**1. Through the official page.** Search, albums, artists, playlists, library, credits and the service's lyrics. TAORUS never talks to a music service itself and never reads your sign-in.

```
click ─ interface ─ Requests (order, no doubles) ─ core in Rust ─ hidden official page ─ the service
                                                                      │
answer ◄──────────── TAORUS's own shape ◄─────────── our bridge reads the page's data
```

How the bridge gets its data differs:

| Service | How |
|---|---|
| YouTube Music | Uses the page's own network manager to ask for a page. One question, one answer |
| Apple Music | Uses Apple's own MusicKit, which the page has loaded |
| Deezer, Spotify | Moves the hidden page to an address and listens to what the page loads for itself. Deezer's library and lyrics are asked for directly |
| TIDAL | The same: moves the page and listens |

"Moving and listening" means the page may load several things for one click, and we must recognise the right one. That is where the fault with TIDAL artists comes from ([KNOWN_ISSUES](KNOWN_ISSUES_AND_ROOT_CAUSES.md), number 3).

**2. Directly, from open sources.** MusicBrainz, Wikidata, Wikipedia, Wikimedia Commons, Cover Art Archive, Apple's public artist pages, LRCLIB. The first six go through the core (`src-tauri/src/web.rs`), which allows only these addresses, says who it is, and asks MusicBrainz at most once every 1.1 seconds, for all of TAORUS together.

## Rules for requests to a service

`ui/src/lib/requests.ts`:

- **Order.** 0 controls and typing, 1 the open page, 2 asked for by hand (lyrics, credits), 3 additions, 4 work ahead. 0 to 2 start at once and side by side. 3 and 4 go one at a time and only while nothing else is running.
- **No doubles.** The same question asked twice at the same time is sent once.
- **Change of service.** What still waits for the old one is dropped.
- **Weak:** what is already on its way **cannot be called back**. Leaving a page lets its request finish, and its answer is kept but not shown. For TIDAL, Spotify and Deezer this matters: their page can only be in one place, so an old question can delay the next.
- **Weak:** the open sources do not go through this. They have no order among each other. Because MusicBrainz is asked one at a time, a booklet in the background can make an artist's page wait.

## Every workflow

"Kept" says how long an answer is used again without asking.

| Workflow | What starts it | Asked | How many | Pause before asking | Kept | If it fails |
|---|---|---|---|---|---|---|
| **Search** | Enter, or a proposal | The service | 1, TIDAL and Spotify up to a few by the page | None | 5 min. Up to 3 days it is shown at once and renewed behind it | Message with "Try again" |
| **Proposals while typing** | Each key | The service | 1 per pause. An older answer is ignored | 110 ms YouTube Music, 140 Deezer, 200 Apple and Spotify, 260 TIDAL | 3 min, 60 texts | The menu closes. Search still works |
| **Album, artist, playlist** | Opening it | The service | 1. TIDAL's page makes several | None | The same as search, 40 pages. In the bridge also 5 min (TIDAL) or 10 (Spotify, Apple, Deezer) | Message. After 9 s "taking longer than usual", after 35 s given up |
| **Covers** | Coming near the visible area | The service's picture host | 1 per picture, in the size of its place | None | The browser decides, by what the host says | The original size, then a symbol |
| **Playlist collages** (TIDAL) | Seen on screen | TIDAL | 1 per playlist, one at a time | None | 3 days. Nothing found: 1 hour | Three misses in a row stop the queue |
| **Side bar playlists** | Choosing a service, waking, signing in, saving a playlist | The service | 1 | None | Not kept. Asked again each time | The list stays short, silently |
| **Lyrics** | Opening lyrics or a booklet | The service. After 0.6 s, or if it has none with times, LRCLIB too | 1 to 3 | None | With times: until TAORUS closes, 60 songs. LRCLIB's 100 | Words without times, then "no lyrics" |
| **Credits** | Opening credits, or a new song while an object is shown | The service | 1 | 350 ms for the object | With the album | Left out |
| **Facts of the album** | A new album while an object is shown | The service's album page | 1 | 350 ms | Last 10 albums, 45 min | The object shows only what the song says |
| **Booklet and sleeve texts** | Opening booklet or sleeve, if you agreed | MusicBrainz, Wikidata, Wikipedia | 5 to 10, one after another | None | With the album | "A source did not answer", "Try again" |
| **Poster photographs** | Opening the poster, if you agreed | Wikidata, Commons | See B | None | With the album | Message |
| **Artist's picture for sleeve and poster** | Opening either | The service's artist page | 1, and the picture | None | With the album | The cover instead |
| **Videos, lettering, concerts** | Opening an artist, if switched on | MusicBrainz and Wikidata side by side, then Apple's page | 2 to about 12, see A | None | A day, 60 artists. Whose page it is: 60 days | The service's own page stays as it is |
| **Is the service there, are you signed in** | Choosing a service | Nothing is asked. The bridge looks at the page | 0 | | | After 15 s of silence "not answering" |

- **Pictures.** Asked for in the size of their place: Spotify in three steps, TIDAL in five, Deezer in three, Apple in nine and as WebP or JPEG as the address says. Outside the visible area they load only when near (`loading="lazy"`). 0.12.4.0 and 0.12.5.0 brought Apple's home from 210 to 56 MB unpacked.
- **Weak:** the object's cover (1,080 points) is loaded again although a smaller one is on screen, because it must be drawn with. TIDAL's goes through the core, which keeps nothing.
- **Weak:** the open sources are asked without conditional requests ("has it changed since?").

## A. Artist pages: video, lettering, concerts, history

**Sources.** All of this comes from the artist's **public page on Apple Music**, read signed out, one page per artist you open. The biography is the service's own text. TAORUS writes nothing.

**Whose page is it?** Through numbers, not names:

```
number at the service ─┬─ MusicBrainz: who has this link? ── its link to Apple Music ─┐
                       └─ Wikidata: who has this number? ─── its Apple number ────────┤ the first answer counts
neither knows it ───────  MusicBrainz by name, and then: do the albums match the ones  ┤
                          on the service's own page? At least 1, or 2 with several     │
                          artists of that name, and more than twice the next ──────────┘
several Apple numbers ──  the one whose albums match, at least twice as well as the next
                                              │
                      Apple's page ── its number and its name must fit ── show it, or nothing
```

**Then** at most four files: the page, the wide photograph, the lettering, and the film (H.264, at most 1,280 points wide), and the film only while it can be seen.

**Where it can fail**

| Point | What you see | Seen? |
|---|---|---|
| The service's page came back without a header | No artist is known, so nothing is searched | **Yes, on TIDAL.** The cause of number 3 |
| MusicBrainz is busy (503). It is asked up to 4 times | Nothing this time, tried again on the next visit | Yes, several times in our tests today |
| Wikidata says "too many questions" (429). It is not asked again | MusicBrainz alone decides | Yes, today |
| Neither knows the artist, and MusicBrainz has no records of them | Nothing | Likely for small artists. **MusicBrainz has no entry at all for "Violenvira"** (asked today) |
| Apple changes its page | Nothing | Not yet |

So for **independent artists** the way through MusicBrainz often ends early. The service's own page must then carry the view alone, and it does.

**Checked today with TIDAL's number for Post Malone:** MusicBrainz knew it, Apple's page was found, with photograph, film and four concerts. The search itself works for TIDAL.

## B. Photographs for the poster

Off until you agree. `ui/src/media/photos.ts` and `shelf.svelte.ts`.

| Question | Answer |
|---|---|
| Where does it search? | Wikidata for the artist, then **Wikimedia Commons**. If switched on, also the Cover Art Archive for scans of this very edition |
| How is the artist found? | By the artist's number at the service in Wikidata. If exactly one entry does not have it: by name among musicians, and only if a single one fits |
| Are album numbers or dates used? | The album is looked up in MusicBrainz to get its **first** release year. The photographs are searched for the years around it |
| How are wrong pictures kept out? | Only the artist's own category and its subcategories. No logos, signatures, plaques, buildings, tickets, covers and so on, by words in the file name. No small, very wide or very tall files. A clear licence and a named author. Taken within 2 years of the release. Undated ones are left out |
| How are they ranked? | **They are not.** Whatever passes is equal |
| How many are asked for? | Up to 100 descriptions in one request, no pictures |
| How many are downloaded? | Previews of 120 points for at most 10, to find near copies. Then one photograph of 1,280 points when its sheet is turned to |
| How is the final one chosen? | **At random** from what passed, up to 5. With "Keep each album's design" the same ones each time |
| How is it kept? | The compressed files in memory with the album: the last 10 albums, 45 minutes. Never on disk |
| The same album again? | Within that time the same pictures. Later a new search, and other pictures unless designs are kept |
| Independent artists? | No Wikidata entry or no category: no photographs, and the poster says so |

**Why did a good poster look broken later?** It was not the photographs. The first sheet, TAORUS's own poster, has four layouts, and one of them **cuts the cover into nine strips on purpose**. The layout is drawn by lot, and anew once the album has left memory. Confirmed with the owner's screenshot. See [KNOWN_ISSUES](KNOWN_ISSUES_AND_ROOT_CAUSES.md), number 2.

**Decided by the owner:** the poster uses the album's artwork, and no picture of the artist is mixed in. That makes it the same for famous and unknown artists, needs no request, and cannot fail on a missing category.

## Proposed changes

1. **One list for everything**, open sources included, with the four levels of the brief: critical, high, normal, low.
2. **Calling back.** Each request belongs to the view that asked. When the view goes, what waits is removed. What runs is ended where that is possible: direct requests yes, a hidden page no. For a hidden page the answer is ignored and the next question need not wait for it.
3. **MusicBrainz:** the artist who is open goes before booklets.
4. **Keep facts on disk** for some days, with a limit, so that the same artist and album are not looked up again.
5. **A pause after refusals,** longer each time, for a source that says "too many".
6. **TIDAL:** recognise an artist's page by what is in it, not by its address alone.
7. **Side bar playlists:** keep for a minute.
