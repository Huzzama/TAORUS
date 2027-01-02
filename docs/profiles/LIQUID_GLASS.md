# Liquid Glass

The fourth profile of our own. Built in 0.24.0.0, from thirteen pictures the owner chose on 2027-01-01. The pictures are references and are not part of this project.

## What the pictures have in common

- **Heavy words on quiet paper.** One black typeface, very large and very tight, sometimes on a thin ruling. Little else.
- **Clear glass that lies across the words and bends them.** It is never a frosted card. What makes it glass is what happens to the letters behind it.
- **Drops that hold on to each other**, like molecules or oil on water.
- **Thin rainbow lines at the rim**, dark and light bands beside them.
- **Liquid fields in one or two colours**, such as blue satin or violet.

## What TAORUS makes of it

| Idea | In the application |
|---|---|
| The player is a molecule | Cover, keys, song, lyrics and volume are pieces of glass that melt into each other |
| The song is a liquid in a tube | A drop stands at its end. While you pull it, a bubble rises out of the player and shows the time |
| One pane follows you | It flows to the record, the song or the place you point at |
| The line that is sung lies under glass | The pane flows from line to line |
| A page opens through a drop | It grows from where you pressed, and closes there on the way back |
| Every record has its own liquid | Made once from the colours of its cover |

Home, library and artists stand on paper. Search and the words in the large player stand on black. A record brings its own tint.

## Rules

- What is read or pressed stands above the glass and is never bent. Only the large names lie under it, and each of them is also written small.
- Drops never lie on the photograph of an artist or on a record.
- Finishes of vinyl, CDs and cassettes are not touched.
- Reduced motion: nothing drifts, grows or flows. The glass simply stands.

## How the glass works

A page cannot be read back from a window, and the browser effect that bends a page exists only in Chromium, not in the engine of Linux and macOS. So `mirror.ts` draws the large words, the covers and the lines a second time into a hidden picture, and `glass.ts` bends that picture in one WebGL layer above the page. The words on the page stay real words that a screen reader finds.

A pane is clear in its middle: there you see the page itself. Its rim shows the second picture.

Cost: nothing is drawn while nothing moves. Drops that drift while music plays ask for at most 30 pictures a second. Only the places with glass are drawn. Without WebGL the interface is complete and only misses the glass.

Type: Mona Sans (SIL OFL 1.1) in three widths, and Geist Mono for numbers.
