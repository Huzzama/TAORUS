# What changed in 0.18.0.0

2026-12-31. Editorial only, after the first look at the prototype: the first line of a title was hard to read, and pages changed without a transition. Local only.

## Titles

**Before:** every line but the last had a second colour from the cover. The rule was 3 to 1 against the page, the usual limit for large type. The typeface made it worse: Bodoni has a cut for each size, and in the largest one the thin strokes nearly vanish. A stroke of one pixel needs more contrast than a thick one.

**Now:** one colour for the whole title, at least 7 to 1. The title uses the cut for smaller sizes (`'opsz' 28`), which keeps its thin strokes. A page of middle brightness becomes a little lighter or darker until the rule holds.

## Movement

| What | How |
|---|---|
| Home, Library, Search, artist | The old page gives way in 140 ms, the new one slides in. From the right when you go on, from the left when you go back. The sections follow one after the other |
| A record from a cover, and back | The cover leads as before. Its old page now fades away instead of disappearing |
| Lyrics, Queue: the large player | Rises from the player line and sinks back into it |
| Between Queue, Lyrics and Credits | The old list fades, the next one slides in |
| Next song | Title and names change softly |
| Full screen | Fades and settles, both ways |
| Settings | Arrives from the right and leaves the same way. Its sections move too |
| Menus, suggestions, questions | Appear softly |

**How it is built.** `Pages.svelte` now only turns pages, and `Page.svelte` is one page. For a moment two of them stand. The one that leaves takes no clicks, no longer listens to the app, and may not colour the frame. `moves.ts` holds the durations. Only position and opacity change, because the browser can do that beside its other work.

**Rules that stay.** The music never waits for a movement. You can click on while something moves. With reduced motion things only fade. A video lies above every page and cannot fade or slide with it, so then the player closes and full screen opens at once.

## Outside the Editorial folder

`Settings.svelte` and `Fullscreen.svelte` belong to all interfaces. They got the movement behind a switch, `soft`, that only Editorial turns on.

## How it was checked

- Slowed down twenty times and looked at: every row of the table above except menus, suggestions and the next song.
- 90 changes, one every 35 ms, with and without reduced motion: one page left at the end, right colours, music position went on.
- Colours again on 100 real covers and 375 made-up pairs.

This was done in a browser with made-up music. Windows results are in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).
