# What changed in 0.26.0.0

## Material 3 with a twist

**What was asked:** a complete interface from Google's Material 3, made for a music player on a desktop, with a twist.

**What was built:** a new folder, `ui/src/profiles/material/`. It has its own navigation, player, pages, large player and full screen. Playback, library, search, lyrics, queue and the 3D objects are the shared ones. [The direction](profiles/MATERIAL.md).

## How its parts work

**Colours (`scheme.ts`, `look.svelte.ts`).** A theme that only swaps one accent breaks when the accent is yellow or the cover is black. Here one colour becomes a whole family of 27 roles, and each role knows the colour that can be read on it. Results are kept in memory, so a cover is only worked out once. A test goes through fifteen difficult colours by day and by night and measures every pair.

**Names that fill their place (`Block.svelte`).** The other interfaces choose one width for a whole title. This one measures every line at six widths and works out the width between them that fits exactly. The letters come from the typeface itself and are not stretched.

**Shapes that turn into each other (`shapes.ts`).** CSS can move one outline to another only when both have the same number of points. So every shape is made by asking "how far is the edge in this direction?" at 144 directions.

**The wave (`Wave.svelte`).** The simple way draws the line again for each step of the song. Here the wave is drawn once. Two boxes slide against each other, and the browser does that on the graphics card without a script. In a test the handle moved at most 0.06 points between two pictures and never went back.

**The player that grows (`Player.svelte`).** It is cut to the size of its column first, and the cut opens. Nothing inside is laid out again while it moves.

## Small additions to shared parts

- `kit/Options.svelte` draws what a profile lets its listener choose. The stored options existed already, but nothing showed them. For now only Material uses it.
- `kit/Settings.svelte` has a layout for Material. The other layouts are unchanged.
- Two new dependencies: `@material/material-color-utilities` (Apache-2.0) and the typeface Google Sans Flex (SIL OFL 1.1). Both are listed in the [notices](../THIRD_PARTY_NOTICES.md).

## What was checked, and what was not

Looked at in Chrome with made-up music: every screen, light and dark, from 760 to 2560 points wide, with long names. Home and a playlist page also in WebKitGTK. Pulling the progress line, pausing, search by keyboard, opening and leaving the large player were tried by a script.

Not checked in 0.26.0.0: real accounts, real covers in large numbers, music videos in this interface, and WebKitGTK on a real Linux computer. Other interfaces were not tested again, as asked.

## 0.26.1.0: seen on a real graphics card

The first build was looked at in headless Edge on the owner's laptop. Home and the full screen with a record took 8.3 milliseconds for each picture, which is the limit of its 120 Hz screen. Three mistakes were found and corrected: a dark frame around the handles of the player, because the frame's colours won over the song's; an artist's name that ran onto the slanted stripe; and the arrow on Home that covered a letter. Narrow letters also got a little more air.

In one run, while the same computer was also building the app, the large player kept the flat cover instead of the record. Ten later runs did not repeat it, and the cause is not known.
