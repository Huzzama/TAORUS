# What changed in 0.25.1.0

## The record that blinked

**What was seen:** when the full screen opened, and each time its bar came or went, the record was gone for a moment. In every interface.

**What the old code did:** two things.

1. When the place of the record changes its size, the drawing surface gets a new size too, and that empties it. The next picture was drawn only in the following frame. So the page was shown once with nothing in it. While the bar slides, the size changes many times, and it blinked many times.
2. The full screen has its own drawing surface. It needs a moment to get ready, and during that moment there was a hole.

**What it does now:** `media/theater.ts` draws at once after every change of size, and its camera goes along with the size instead of following later. For the second part, the view that leaves takes a picture of its record. The new view shows it in exactly the place where the record will be, until its own is ready (`media/last.ts`).

**How it was checked:** a script looked at every frame while the full screen opened, the bar went and came back, and the full screen closed. There was never a hole.

In Neumorphism the page below also shone through for a moment, and the light player turned dark before it left. Both are corrected.

## Names that were missing

**What was seen:** "070 Shake" had no name on its page. It looked like a question of length. It was the **space**.

**Why:** the typeface is split into files by letters. One very small file holds a rare sign and also the space. The build packed files that small into the style sheet, and the app's security rule refuses typefaces that come that way. Neumorphism waited for that file for ever and showed nothing. "Escapism." has no space, so it worked. The development page has neither the packing nor the rule, so the check before 0.25.0.0 did not find it.

**What it does now:** typefaces always stay files (`vite.config.ts`), so the security rule stays as strict as it was. And a typeface that does not come can no longer hide a name: then another one is used. The same wait was in Editorial and Liquid Glass, and it is corrected there too. A name that is very long gets more lines and smaller letters.

## The name that fills

It was carved again in 300 steps for a song, which is a step of two points or more in a large title. Now it is carved twice, all raised and all sunk, and the edge between the two moves a quarter of a point at a time. In a test of six seconds the largest step was 0.26 points and nothing was carved anew. When the song is paused, nothing is drawn.

## The artist page

The threads cover the whole page, in pieces as high as the window that are made only near the place you look at. They keep off the photograph and the name. Songs and sections are raised plates, so every word stays easy to read.

## Not checked

A real account, and macOS.
