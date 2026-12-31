# What changed in 0.16.0.0, and why

The ground under the interfaces. The five Defaults look the same as before. What is new lies below them: TAORUS survives an interface that breaks, no longer forgets settings, gives memory back, and can take a new interface as one folder.

These are steps 1 to 7 of the [migration plan](PROFILE_MIGRATION_PLAN.md). **Editorial has not been started.**

Each part says what was there before, why it changed, what happens now and how it was checked.

## 1. Memory of the 3D object

**Before.** Every time a player with a record was opened and closed, the old page stayed in memory. Opening it eight times took the page from 3,789 to 8,397 elements.

**Why.** three.js, the library that draws the record, notes for each shape which drawing surface uses it. TAORUS keeps shapes such as the disc for the next time, which is right. But nobody told the shapes that a surface was gone, so they held on to it, and it held on to the whole old page.

**Now.** When a view ends, `letGo()` in `media/objects/common.ts` tells the shapes. They stay, the surface goes.

**What we learn.** Memory in JavaScript is freed when nothing points at it any more. A thing that lives long (the shape) must not keep a list of things that live briefly (the surfaces), or it has to be told when they end.

**Checked.** 35 changes of interface: 4,290 elements after the first round and after the seventh.

## 2. An interface that breaks

**Before.** An error in an interface left an empty window. Choosing another one did not help, and it was empty again after a restart, because the broken one was saved.

**Now.** `App.svelte` puts a safety net (`<svelte:boundary>`) around the interface. If it fails, while its code loads or while it draws, TAORUS shows the Default of the service, says so, and saves that choice. If a Default itself fails, another one is tried. If none works, a plain page offers "Try again", so there is no endless loop. The music goes on, because it plays in a different window.

**Checked.** The test in part 4 breaks an interface in both ways.

## 3. A settings file that forgives

**Before.** The settings were read as one piece. One value that TAORUS did not know, and *all* settings went back to the beginning. Fields from a newer version were deleted at the next save.

**Now.**

- Each setting is read alone. One that cannot be read gets its default, the others stay.
- What this version does not know is kept and written back.
- `settings.backup.json` is a copy of the last file that could be read completely. A damaged one is kept as `settings.damaged.json`, and TAORUS starts from the copy. The copy is made at each start, so what was changed since the last start is not in it.
- The interface sends only what was changed (`change_settings`), and the core puts it into its own newest state. Before, it sent everything, so two changes at the same moment could undo each other.

**What we learn.** A file that several versions share has to be read with patience: use what you understand, keep what you do not, and never make one bad line cost the rest.

**Limit.** Versions up to 0.15 cannot learn this. If you open one of them and save there, options of interfaces that a newer version stored are removed. All other settings stay.

**Checked.** Five new tests in the core, with old files, wrong values, unknown fields and damaged files.

## 4. A test that changes interfaces

`npm run test:profiles` opens a real browser, with invented music, and for every interface in the list:

- shows seven views with each of the five services, in landscape and portrait,
- looks whether play and the settings can be reached and nothing is wider than the window,
- changes back and forth and compares song, playback, queue, page and service,
- counts the elements before and after,
- breaks an interface on purpose.

A new interface is tested without writing anything new. The test uses `playwright-core`, a free tool under the Apache 2.0 licence that is only needed for development and is **not** part of TAORUS.

**It has already been useful.** It showed that a song seems to jump back a fraction of a second at a change. That is the clock of the sample music being corrected, and is normal up to half a second.

## 5. One folder for each interface

**Before.** An interface was spread over five places: its folder, the list, the colours, the settings and the fonts.

**Now.** `profiles/<name>/profile.ts` says who it is, and `profiles/index.ts` has one line for each. The interface itself is loaded when somebody chooses it, with its fonts. The old one can be used until the new one is there, and the last choice wins.

| At the start | 0.15 | 0.16 |
|---|---|---|
| Script | 484 kB | about 345 to 365 kB, depending on the interface |
| Style | 198 kB | about 75 to 90 kB |

**Checked: the empty interface.** We made one with a page, a play button, the record and two options. It needed one folder and one line in the list (an import and its name). The test from part 4 took it at once: 420 views and 72 changes, nothing lost. Then it was removed again.

## 6. A place for the options of an interface

An interface can list options (a colour, a switch, a choice, a range). TAORUS checks them, stores only what differs from the interface's own value, keeps named sets, and gives the values to its style as `--opt-paper` and so on. One interface cannot change the options of another or a global setting.

**There is no window for it yet, and none of the Defaults has options.** The window comes with Editorial, when there is something to choose.

## 7. The record without its buttons

`PhysicalMedia.svelte` was one part with everything. It is now three: `AlbumObject` (the object and its gestures), `ObjectTools` (the buttons) and `ObjectNotes` (sources, offers, messages). `PhysicalMedia` puts them together as before, so the Defaults did not change. Editorial can take the object and draw its own buttons.

**Checked.** Vinyl, CD and cassette: put back, open, turn, poster, booklet, photobook, pages, arrow keys and full screen.

## 8. Page logic and controls in one place

**Before.** Questions such as "does this page's music play?" or "when is Next switched off?" were answered in up to five copies.

**Now.** `lib/pages.ts` and `lib/pageview.svelte.ts` answer the first kind, `lib/controls.ts` the second. They contain no markup and no style. Spotify Default uses them as a proof, and its page file is 29 lines shorter. The other four keep their own code until somebody works on them anyway.

**The copies were not all the same.** Searching in a list of songs looks at the names of artists in the Deezer look, and not in the Spotify look. That difference is kept, with a name (`byArtists`, `byLine`), and a test that holds it.

## What was tested and what was not

| Check | Result |
|---|---|
| 100 pictures of the five Defaults, before and after, sample data | No visible difference. At most 7 single pixels at the edge of a symbol or cover are a little lighter or darker |
| Tests of the interface and adapters | 320 passed |
| Tests of the core and desktop part | 98 passed, one needs the network and was left out |
| Changing interfaces, with sample data in a browser | 350 views, 60 changes, 2 broken interfaces: nothing lost |
| Linux app | Opened and played, see [LINUX.md](LINUX.md) |
| macOS app | **Not run** with this version |

On an MSI laptop with Windows, signed out, with real music from YouTube Music, 2026-12-31:

| Check | Result |
|---|---|
| 23 changes of interface while music plays: 12 with the small player, 6 with the record, 5 with a video | The music never paused or jumped. Same song, queue and service. The record stayed open at the same page, the video window went to its new place each time |
| Time until the new interface stands | 16 to 175 ms, typically 52 |
| Elements in memory after 20 changes with the record | 0.15: 4,717 to **73,572**. 0.16: 4,740 to **6,002**, the same after 10 and 20. One run of each |
| Restart | The chosen interface was there again |
| Unknown interface, a wrong value and an unknown field in the settings | Only the wrong value went back to its default |
| Half a settings file | TAORUS started from the copy |
| Start until something is shown | About 25 ms later than 0.15 (677 instead of 650 ms) |
| Pictures of the large player and of search, all five Defaults, against 0.15 | No different pixel |
| Pictures of the home page | Its content differs at each start. TIDAL and Apple Music looks compared by eye: the same. The other three not |

**Not tested on Windows:** changing interfaces with the other four services, signed in, or in portrait.

Still as before: a change of interface scrolls the page to its top and forgets text that was typed but not sent. That is step 8 of the plan.
