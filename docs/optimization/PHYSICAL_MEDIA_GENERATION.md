# How records, CDs and cassettes are made

State of 2026-12-30, version **0.12.5.0**, before any change of this milestone. The idea behind them is in [PHYSICAL_MEDIA.md](../PHYSICAL_MEDIA.md). This document is about how they are built, what they cost, and where they go wrong.

## From a song to an object

```
song ─ release.ts ─ which album, year, songs, sides, format
        cover ───── palette.ts ─ four colours
                    design.ts ── seed: paper colour, layouts, pattern
        paint.ts ── draws each print on a canvas: sleeve, labels, pages
        objects/ ── shapes and movement, one file for each format
        theater.ts ─ one camera, one light setup, one drawing loop (WebGL 2, three.js)
```

One object at a time. While one leaves and the next arrives there are two for about a second. The library and the graphics context exist only while a player is open.

## What it costs

Counted in the running program, player in its usual size:

| | Record | CD | Cassette |
|---|---:|---:|---:|
| **Triangles** drawn per picture | 2,016 | 1,922 | 4,276 |
| **Draw calls** per picture | 22 | 28 | 47 |
| **Vertex data** on the graphics card | 38 KB | 40 KB | 223 KB |
| **Vertices**, about (32 bytes each) | 1,200 | 1,240 | 7,000 |
| **Different shapes** | 7 | 11 | 11 |
| **Textures** at first | 5 | 7 | 6 |
| **Texture memory** at first | 8.7 MB | 14.3 MB | about 13 MB, but 26.6 uploaded |
| **Texture memory** with everything opened | 32.0 MB | 37.2 MB | about 34 MB |

- **Triangle:** the smallest surface. **Vertex:** a corner, with place, direction and picture position. **Draw call:** one order to the graphics card. **Texture:** an unpacked picture. They are four different costs, and a small number in one says nothing about the others.
- The earlier report gave 2,808 triangles for a record. It was counted with the needle and slipmat of another interface.
- **Are they light? Yes.** A phone draws a hundred times more. The shapes could be ten times finer without anyone noticing the load. The cost is in the textures and in lighting every point 60 times a second.
- The cassette's shell has 7,000 vertices because three.js does not share corners in extruded shapes. Harmless.

## Colours from the cover

`palette.ts`: the cover is reduced to 48 × 48 points. The points are grouped in a colour space that matches the eye (OKLab), into at most 8 groups. The groups are ranked: size to the power of 0.6, times 0.35 plus four times the strength of the colour. The first four that differ enough are taken. A cover of one colour gets darker and lighter relatives.

This part never uses chance: the same cover always gives the same four colours.

**Its weakness for records:** a large dark area still wins over a small strong colour. Example from our test, a black cover with some red: `#0e0e12` comes first, the red second.

## Design

`design.ts`: a number, the seed, decides the paper colour, one of 4 backs, one of 4 posters, one of 3 labels, the cut-out for the inside, and one of 6 patterns.

- **With "Keep each album's design"**: the seed comes from the album's number, and the result is saved. Always the same.
- **Without it, which is the default**: the seed is a random number. It is drawn once and kept with the album in memory: the last 10 albums, 45 minutes. **After that the same album gets another look.** This answers the question in the brief: yes, it changes after the cache expires.

Kept in memory: seed, colours, layouts, pattern, and the cover's picture. Not kept: the finished prints. They are drawn again each time an object is put on.

## Record

**Shape.** Two flat rings with 128 corners and a real hole, a rounded edge, the wall of the hole, and two labels. The sleeve is two boxes and a spine that turns half as far as the cover. The slipmat is a plate with a pin. The grooves are not a shape: `shaders.ts` calculates how light would streak along them, including the gaps between songs.

**Label.** A 512-point canvas in one of three layouts: part of the cover above, one plain colour above, or thin rings in the four colours. Title, artist, company and year below.

**Black or coloured.** Settings decide between black records and "album colours". For coloured ones a 512-point picture is painted once per object:

| Pattern | Chance | What is painted |
|---|---:|---|
| `solid` | 1/6 | The first colour |
| `translucent` | 1/6 | The first colour, 72% opaque |
| `splatter` | 1/6 | The first colour, with 270 small spots of the other three |
| `stripes` | 1/6 | Bands of all four |
| `marble` | 1/6 | The first three colours, bent by slow waves |
| `dots` | 1/6 | The first colour, with a grid of dots in the second and third |

**Why so many are ugly.** Four rules work together:

1. **The pattern is drawn by lot, without looking at the colours.** `dots` and `splatter` are a third of all records.
2. **The ground is always the first colour.** On a dark cover that is nearly black.
3. **The light darkens it further:** the print is raised to the power of 1.08 and multiplied by 0.82.
4. **Dots are small** (a quarter of an 11 × 11 grid step), so they stay specks.

A dark cover therefore has a chance of one in three to become a black record with coloured specks. With `solid` it simply becomes a black record although "album colours" was chosen.

## CD

| Real shapes | Flat pictures or layers |
|---|---|
| Disc: two rings with a hole, clear edges outside and inside | Print of the disc, 1,024 points, in one of 3 layouts |
| Tray, lid, bar with nine ribs, lid walls | Front of the booklet and its back |
| Hub, clamp, base | Inlay behind the disc, back card, titles on both edges |
| | A pale strip on the lid that looks like a reflection, and the dark circle under the disc |

The rainbow on the reading side is calculated from the light, with the real distance between the tracks.

**Fault found while testing:** in the layout with rings, each ring shows a small notch. The circle is drawn a little too far round before it is cut out. A small correction in `discPrint`.

## Cassette

| Part | How |
|---|---|
| Shell | One extruded outline with real holes and a window, 74% opaque, in a colour of the cover or grey |
| Labels A and B | Canvas, 1,024 × 640: title, side, song, four stripes in the album's colours. In one of three designs a strip of the **cover** |
| Reels | Hub, six teeth, a brown roll whose size follows the song |
| Card | Canvas with the **cover** above and the names below |
| Case | Tray, smoked walls, spine, lid |

So it is mostly colours and text. The cover appears on the card, on the back, and on one of the label designs.

**Printed twice.** When a cassette appears, its labels, card and lining are drawn and uploaded, and at once again, because the interface announces "facts have arrived" for facts that were already there. About 13 MB of uploads and some milliseconds for nothing. Records and CDs have the same path, but most of their prints wait until they are seen.

## Booklet

A sheet that bends, with 16 columns, and two flat pages. Pages are 900-point canvases, drawn when they come into view. At most six are kept. Number and kind of pages follow from what is known: cover, art, songs, service's text, stories, lyrics, credits.

While a song's words are open, **all kept pages are painted again for each new line**, not just the one with the line. That is up to four pages of 4.3 MB every few seconds.

## Posters

A sheet in four quarters that share one texture. Folded twice, it opens to the side and then down. Sheet 1 is TAORUS's own, in one of four layouts:

| Layout | |
|---|---|
| 0 | The whole cover, title below |
| 1 | The cover in a circle, on rings of colour |
| 2 | The title very large, the cover as a band |
| 3 | **The cover cut into nine strips, each moved sideways by chance**, with the album's colours in the gaps |

Sheet 2 is the service's picture of the artist, the next ones photographs. Layout 3 is the "corrupted" poster.

## What is attached to what

```
stage
└─ holder (enters, leaves, leans with the mouse)
   └─ object
      ├─ set (steps back when a poster or booklet comes out)
      │  ├─ sleeve or case   ← turns when you turn it
      │  │  ├─ lid or cover  ← opens
      │  │  └─ back, spine
      │  ├─ record, disc or cassette   ← its own place, does NOT turn with the sleeve
      │  │  └─ what spins
      │  ├─ its shadow
      │  └─ slipmat, needle
      └─ poster or booklet
```

**This is the cause of the disc cutting through its case.** The record is a *neighbour* of the sleeve, not a part of it. When the sleeve turns, nothing tells the record. The same holds for all three formats.

**Correct:** while the disc lies in its case, its place must be calculated from the case: same turn, same step back, and its own small distance from the middle. On the way out it moves from "place in the case" to "place on the table". Then opening, taking out, turning the disc alone and the poster stay as they are.

## Made anew without need

| What | When |
|---|---|
| Labels, card, lining of a cassette | Twice at the start |
| All kept booklet pages | At each new line of the lyrics |
| The whole object | At each change between formats. Accepted: keeping all three would triple the textures |
| The pattern of a coloured record | At each facts update of the same album. Should be kept |
| Shapes and plain materials | Not at all. They are made once and shared |
