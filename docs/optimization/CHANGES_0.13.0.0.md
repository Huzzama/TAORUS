# What changed in 0.13.0.0, and why

The other documents in this folder describe 0.12.5.0, before these changes. This one goes through the same list: what happened before, what is different, and how it was checked.

**How to read "checked":**

| Word | Meaning |
|---|---|
| **Tested** | It ran, and the result was seen or compared by a test |
| **Not tested** | Nobody has seen it run yet |
| **Needs an account** | Cannot be seen in our test environment, which has no account at any service |

## 1. Services are let go sooner

- **Before:** each service had its own clock and was closed after five minutes. Nothing limited how many were open. Five services in one minute meant five complete websites in memory: 1,921 MB asked for at the peak.
- **Now:** the services you left are put in order by how long ago that was. Two stay (one on macOS and Linux, where pages cannot sleep). Any beyond that is closed after ten seconds. One that plays is never closed, and one with a paused song keeps 30 minutes if it is among the two.
- **Why two:** going back and forth between two services is common and should be quick. A closed service needs a few seconds to open again.
- **Where:** `crates/core/src/session.rs`, `over()`.
- **Checked:** tested by unit tests with an invented clock. Measurements on Windows: see the end.

## 2. Covers and pages in memory

- **Before:** ten albums kept their unpacked covers for up to 45 minutes, even with the player closed. One cover of 1,080 points takes 4.7 MB unpacked.
- **Now:** 30 seconds after the player closes, all but the present one go. The *design* of an album is only a few numbers, so that stays, and the record looks the same later.
- **Checked:** tested.

## 3. Requests

- **Before:** two levels, "at once" and "in the background". A search that you had already replaced still ran to its end. Each question to a database used a new connection, and "busy" ended the search.
- **Now:** five levels, from the controls down to work ahead. Every request belongs to whoever asked. When you leave the page, what still waits is dropped. "Busy" is followed by a growing pause. Answers from open sources lie on disk for a week, Apple's public pages for a day, 400 at most.
- **Honest limit:** a page that a *service* is already loading cannot be called back. It no longer holds others up.
- **Where:** `ui/src/lib/requests.ts`, `ui/src/lib/sources.ts`, `src-tauri/src/web.rs`.
- **Checked:** tested by unit tests for order, dropping, sharing and pauses.

## 4. TIDAL's artists

- **Before:** TAORUS opened the page and took the first answer with the right number. TIDAL sends several, and one is only a short record with a name. That gave an empty page, and the empty page was remembered.
- **Now:** only an answer that holds an artist's page counts. If none comes in ten seconds, TIDAL's own search is asked and filtered by the artist's **number**, not by the name. No artist is named in the code.
- **Checked:** tested with saved answers in every order. **Needs an account:** Travis Scott and Violenvira.

**Videos and concerts** are found through MusicBrainz. If that does not know TIDAL's number, Apple's open shop search is asked by name, and an artist is accepted only if at least half of the compared albums are the same. Violenvira has no entry in MusicBrainz, so little may be found there. Then the page stays as it is, without a guessed picture.

## 5. The disc and its case

- **Before:** case and disc were neighbours in the scene. The case turned, the disc did not know.
- **Now:** as long as the disc is inside, its place is worked out from the case. On the way out it moves over to a place of its own, and turns face up before it goes back in.
- **Checked:** 60 tests calculate for many angles and moments whether disc and case cut through each other, for all three formats, with booklet and turned over. They found three more faults that nobody had reported: a disc that turned while it was sliding in, two surfaces at the same depth, and a camera that cut the disc. All are corrected. Pictures of whole movements were also looked at.

## 6. Colours of records

- **Before:** the ground was the colour with the largest *area*, and the pattern was drawn by lot. A dark cover gave a black record with coloured specks.
- **Now:** colours are chosen by strength and lightness, and the pattern must suit them. Specks only lie on a light ground. No pattern was added or removed. An album keeps its record.
- **Checked:** tested, and a sheet of examples was looked at.

## 7. Poster

- **Before:** one of four layouts by lot. One of them cut the cover into strips on purpose. It looked broken.
- **Now:** one layout with the whole cover. The way it is pulled out is unchanged. Photographs that you switched on yourself still lie behind it as further sheets.
- **Checked:** tested.

## 8. Lyrics

- **Before:** after scrolling, the text waited four seconds and jumped back at the next line. The scroll bar and the keyboard were not noticed at all.
- **Now:** following and reading are two clear states, explained in [LYRICS.md](../LYRICS.md#following).
- **Words that light up** in Apple Music Default are moved by the browser's own animation, started at the exact place in the song. So TAORUS calculates nothing for each picture. If the song jumps by more than 0.3 seconds, it is started again.
- **Checked:** tested in all five interfaces in a browser: opening, jumping, wheel, button, another window size, keyboard, choosing a line. **Needs an account:** whether Apple gives us the times for words.

**Booklet on macOS:** the cause was never confirmed. Three possible ones are gone: another title or number for the same song, an answer without times that was kept, and a missing length. **Not tested** on a Mac.

## 9. The whole row

- **Before:** each row had an invisible button over it. In two interfaces the cover lay above it and swallowed the click. TIDAL Default had no such button at all in its song tables, only a small one in the first column.
- **Now:** one rule for all, in `ui/src/lib/rows.ts`: a click on a row presses its main button, unless it hit something with a purpose of its own. The artist's name stays a link where it was one.
- **Double click** counts once. Otherwise the second click would start the song again, or press something on the page that has just opened.
- **Checked:** tested. Every list was probed on a grid of points in all five interfaces and no dead point was left. Heart, menu, right click and dragging were tried in all five.

## 10. The performance session

New in the report: when memory rose and fell most and what was noted in the same seconds, how long each service was open, asleep and closed, and what is kept at the beginning and at the end. Still only kinds and numbers. A test session was searched for the invented titles it played, and none was in the report.

## Measured on Windows

Five services one after the other, 20 seconds each, then waiting. The owner's computer, 2026-12-30, an empty profile, signed out. **One run each**, so differences below 10% prove nothing. During the run of 0.13.0.0 the computer was in use and the window was clicked once.

| | 0.12.5.0, in memory / asked for | 0.13.0.0 |
|---|---:|---:|
| Highest | 1,651 / 1,921 MB | 1,523 / 1,859 MB |
| About one minute after the last service | 485 / 1,337 MB | 442 / 998 MB |
| After about six minutes | 373 / 617 MB | 276 / 656 MB |

What this says:

- **The peak has hardly changed.** 3% less was asked for. A service takes most of its memory while it opens, and the limit only acts ten seconds after you leave one.
- **After the peak, memory is given back much sooner:** 340 MB less asked for after one minute, because three pages were already closed.
- **In the end both are alike.** The same single service is open then. The lower number "in memory" is probably Windows moving pages to disk, not memory saved.

So the limit helps while you change services often, and does not lower the highest point. Lowering that would mean closing a service at once when the next one opens, and waiting for it each time you go back.

The large player, the 3D objects and the owner's own profile have not been measured again yet. That is what the 30-minute session is for.
