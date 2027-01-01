# Known issues and their causes

State of 2026-12-30, version **0.12.5.0**. What was done about each: [CHANGES_0.13.0.0.md](CHANGES_0.13.0.0.md). "Confirmed" means that the fault was reproduced or read in the code and fits what the owner saw. Everything else is marked as a guess.

| # | Issue | Cause |
|---:|---|---|
| 1 | Disc cuts through its case | **Confirmed** |
| 2 | Poster looks cut to pieces | **Confirmed** |
| 3 | Some artists do not open on TIDAL | **Mechanism confirmed**, one step to be seen on a signed-in TIDAL |
| 4 | No videos or concerts on TIDAL | **Partly confirmed**, follows from 3 |
| 5 | A click on a song's cover does nothing | **Confirmed** |
| 6 | Main lyrics do not follow reliably | **Partly confirmed** |
| 7 | Booklet lyrics do not follow on macOS | **Unknown** |
| 8 | Black records with coloured specks | **Confirmed** |
| 9 | Peaks near 1,800 MB when changing services | **Confirmed** |
| 10 | Graphics process at 400 to 700 MB | **Partly confirmed** |
| 11 | Cassette printed twice, booklet pages too often | **Confirmed** |
| 12 | Notches in the rings of a CD | **Confirmed** |

## 1. The disc cuts through its case

- **Seen:** the sleeve turns, the record stands still and shows on both sides of it.
- **To see it:** open the player, "Put back", then drag the object sideways or press "Turn sleeve". The same with CD and cassette.
- **Where:** all services, all interfaces, all systems. `ui/src/media/objects/vinyl.ts`, `cd.ts`, `cassette.ts`.
- **Evidence:** The owner's recording of 2026-12-30 shows it for all three formats (27 s, seen as still pictures, two per second). Reproduced with half-turned objects.
- **Cause, confirmed:** sleeve and disc are neighbours in the scene. `step()` turns the sleeve, and moves the disc without knowing about that turn.
- **Correction:** while the disc is inside, calculate its place from the case. On the way out move over to its own place.
- **Tests:** at every angle, the inside disc must lie between front and back panel. The same with open case, on the way out, turned back, with booklet.

## 2. The poster looks cut to pieces

- **Seen:** the cover in strips that are shifted sideways, with blocks of colour in the gaps. Closing and opening again does not help.
- **To see it:** play an album whose lot falls on layout 3. One in four.
- **Where:** vinyl, all services and systems. `ui/src/media/paint.ts`, `poster()`.
- **Evidence:** The owner's screenshot: nine strips, gaps in the album's colours, title block intact. That is exactly what layout 3 draws.
- **Cause, confirmed:** **it is no damage. A layout does it on purpose.** The layout is drawn by lot, and again when the album has left memory after 45 minutes or ten other albums. So a poster that was whole comes back in strips.
- **Not the cause:** decoding, texture reuse, races and sizes. We checked the path: each sheet is a new canvas and a new texture.
- **Correction:** one layout for all albums, with the whole cover. No artist pictures in between.
- **Tests:** the same album gives the same poster for any seed. The cover is drawn once, unclipped and in its own shape.

## 3. Some artists do not open on TIDAL

- **Seen:** "Nothing here. TIDAL showed nothing here yet." Travis Scott and Violenvira fail, Post Malone works.
- **Where:** TIDAL in **every** interface. It is not Apple Music's look. `bridge/src/tidal/index.ts`, `openPage` and `read`.
- **How it works:** TAORUS moves TIDAL's page to `/artist/<number>` and waits for an answer whose address ends in `/artist/<number>` or `/artists/<number>`.
- **Evidence:** answers saved from TIDAL's real page contain **several** that fit: the artist page (`/v2/artist/8847`), and two short records (`/v2/artists/8847?include=…`) with name and links only. Put through TAORUS's own code, the first gives a page with ten sections. The short ones give **exactly the message on the owner's screenshot**.
- **Cause:** the first answer to arrive is taken, whichever it is. Then it is kept for 5 minutes, and the interface keeps the empty page too, so trying again does not help.
- **Not the cause:** search results, names, spelling, wrong numbers. The number was right, or no answer for it would have come.
- **Still to be seen:** that this race is what happens for those two artists in a signed-in TIDAL. No account can be used in our test environment.
- **Correction:** accept an answer only if it holds an artist's page. Never keep an empty page. If only the short record comes, show the artist with name and search for their music.
- **Tests:** the answers in every order. Only the short one. None.

## 4. No videos or concerts on TIDAL

- **Seen:** they appear with the other four services, not with TIDAL.
- **Evidence:** the search itself works with TIDAL's numbers. Post Malone (6521080) was found through MusicBrainz today, with photograph, film and four concerts. The search starts from the page's header. An empty page has none.
- **Cause, confirmed for the artists of number 3:** no header, no search.
- **Cause for others, a guess:** MusicBrainz ("busy", 503) and Wikidata ("too many questions", 429) refused several of our own questions today. A refusal ends the search until the next visit. The other services are affected as well, but were asked at other times.
- **Correction:** search with the artist that was opened, not with the page that came back. Repeat after a refusal, with growing pauses. Artists before booklets.
- **Limit that stays:** nobody has an entry for Violenvira in MusicBrainz. Then nothing extra can be shown for certain, and the page stays TIDAL's.
- **Tests:** a page without header still starts the search. A refusal is repeated and not remembered as "nobody".

## 5. A click on a song's cover does nothing

- **To see it:** open a playlist and click the small cover.
- **Where:** the interfaces **TIDAL Default** and **YouTube Music Default**, with any service. In Apple, Deezer and Spotify Default the cover works.
- **Evidence:** every row was probed on a grid of points in all five interfaces. In these two, the whole cover was dead. In all five, a few points between the buttons at the end of the row were dead too.
- **Cause, confirmed:** each row has an invisible button over its whole width. The cover lies above it, because it has a position of its own, and swallows the click. Three interfaces switch that off for the cover, two do not.
- **Correction:** one shared rule for rows instead of five.
- **Tests:** the grid of points, in all interfaces, for lists of albums, playlists, songs, search and queue: every point is either the row or a real button.

## 6. Main lyrics do not follow reliably

- **Seen:** the line runs out of sight.
- **Evidence:** in a browser, the line stands at 40 to 45% of the height in all five interfaces, after opening and after jumps. So the basic movement works. These cases do not:
  - after scrolling by wheel it waits 4 seconds and then, **at the next line**, jumps back. That is neither "stop" nor "continue";
  - dragging the scroll bar or using the keyboard is not noticed, so it fights with you;
  - it moves only when the line **changes**. After resizing, or when lyrics open during a long pause, nothing brings the line back;
  - times that are missing (the service has no timed lyrics) look the same as a fault.
- **Cause, confirmed for these four.** Whether one of them is what the owner saw is not certain.
- **Correction:** two clear states, following and reading. Scrolling by hand in any way means reading. A round button brings following back.
- **Tests:** each way of scrolling, the button, resizing, a jump, another song.

## 7. Booklet lyrics do not follow on macOS

- **Seen:** the words are there, no line lights up. CD and cassette.
- **Evidence:** in WebKitGTK, the same family of browser as on the Mac, the line lights up and moves on (tested today with invented lyrics). So drawing and clock work there. No Mac is connected now.
- **Cause: unknown.** Ideas, none confirmed:
  1. The song that plays has another number than the one in the album's list, and its title is written differently, for example with "feat." Then its page is there, but not known as "the song that is on". This would depend on service and album, not on the system.
  2. The lyrics came without times.
  3. The Mac had an older version.
- **Correction:** make 1 impossible as far as we can (compare titles without additions, and lengths). Then test on the Mac.
- **Tests:** a song with another number and with "feat." in its title.

## 8. Black records with coloured specks

- **Where:** "Album colours", all services and systems.
- **Cause, confirmed:** pattern by lot, ground always the first colour, light darkens it, specks stay small. Explained in [PHYSICAL_MEDIA_GENERATION.md](PHYSICAL_MEDIA_GENERATION.md#record).
- **Correction:** choose the ground by strength and lightness, not only by area, and the pattern by whether the colours suit it. No new patterns.
- **Tests:** for a range of covers: never nearly black unless the cover has no colour. Specks only where they stand out. The same album, the same record.

## 9. Peaks near 1,800 MB when changing services

- **Evidence:** measured with five services: 1,921 MB asked for, 1,651 MB in memory. After sleep 1,337 and 485. After closing 617 and 373.
- **Cause, confirmed:** every service stays awake for 30 s and is closed only after 5 minutes, each on its own clock, without a limit on their number. On macOS and Linux they do not even sleep.
- **Correction:** at most two besides the active one. See [the life cycle](RESOURCE_USAGE_ANALYSIS.md#proposed-life-cycle).
- **Tests:** five services in one minute, a paused song, a playing one, a sign-in window, choosing one in the moment it closes.

## 10. Graphics process at 400 to 700 MB

- **Cause, partly confirmed:** it draws all pages together. Blur cost 115 MB and is fixed, the 3D object about 30 MB. **About 160 MB in the large player, and about 300 MB in the owner's own profile, are not explained.** It is not WebGPU, which TAORUS does not use.
- **Correction:** none before the 30-minute session shows what goes along with it.

## 11. Printed twice, and too often

- **Evidence:** uploads counted. A cassette sends its card once and both labels twice more than needed. Each new line of lyrics paints all kept pages of the booklet.
- **Correction:** ignore "facts arrived" if nothing new arrived. Paint only the page with the line.
- **Tests:** count of uploads for each format, and for one line.

## 12. Notches in the rings of a CD

- **Cause, confirmed:** `discPrint` draws each circle for 7 radians instead of 2π before it cuts the inner one out. The overlap leaves a notch.
- **Correction:** full circles.
