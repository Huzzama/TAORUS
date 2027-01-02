# Experimental: design brief

Written 2027-01-01. Status: **direction approved on 2027-01-01**, details may change after the prototype. Sources are in the [reference analysis](EXPERIMENTAL_REFERENCE_ANALYSIS.md), pictures in the [studies](experimental-studies/README.md).

## The idea in one sentence

**Every record gets its own sign, and the signs build the interface.**

In the other profiles a name is text beside a picture. Here the name is drawn, and it is as strong as the cover. A library looks like a wall of signs. A page is made from one sign, one picture and a few true facts.

| Profile | Carried by | Feels like |
|---|---|---|
| Editorial | Photograph, column, spine | A printed magazine |
| Y2K Chrome | Liquid objects, depth, light | A world behind glass |
| **Experimental** | **Lettering, flat colour, hard edges** | **Signs on a wall** |

There is no depth, glow, glass, gradient or soft shadow on the pages. The only object with volume is the real record.

## Four rules

1. **One thing is enormous, the rest is small.** Each page has one giant form. Everything else stays at reading size.
2. **Two colours and one neutral** in each composition. Home shows several compositions side by side.
3. **Decoration has to work.** Bars show time. Stripes mean the end of a page or something waiting. Arrows lead somewhere. What does nothing can be switched off.
4. **Each page breaks the grid once.** Album: the name stands on its side. Artist: the name crosses into the photograph. Lyrics: the current line runs from edge to edge.

## Typography

| Role | Type | Used for |
|---|---|---|
| **Sign** | Our own constructed lettering, drawn by code | Album, playlist, artist and song names as large forms, search words |
| **Loud** | Big Shoulders, weight 900 | Lyrics, track numbers |
| **Wide** | Archivo at its wide setting | Headings of pages and sections |
| **Plain** | Archivo at normal width | Everything that has to be read |
| **Data** | Geist Mono | Facts: year, length, quality, time |
| **Quiet** | Source Serif 4 | The artist beside lyrics, long text, booklets |

**How the signs work.** Each letter is a shape of thick blocks with thin slits on a grid of three by five. The letters stretch until each line fills its box, so one name becomes one rectangle. Two sets of corners exist: round and cut. The record's own number chooses between them, so a record always looks the same. In some names one round letter becomes a disc.

**What they cannot do, and the answer to it:**

- They are hard to read when small. So the plain name stands near every sign, signs have a smallest size, and a screen reader gets the plain name.
- They cover A to Z, 0 to 9 and `&` today. Accents and punctuation still have to be drawn. **We never drop an accent from a name.**
- Other scripts, such as Japanese, Korean, Cyrillic or Arabic, fall back to the heaviest plain letters in the same box. Building them as in the references is not something code can do well for free.
- Long names stop at four lines. Beyond that they use Big Shoulders.

**Licences.** Big Shoulders and Geist Mono carry the SIL Open Font License 1.1, read in their packages on 2027-01-01. It allows bundling with software when the licence travels along. Archivo and Source Serif 4 are already in TAORUS. New weight on disk: about 58 KB for Latin. Both are loaded only when the profile opens.

## Colour

Derived from the references, then moved until text on them can be read.

| Pair | Ground | Ink | Contrast |
|---|---|---|---|
| Lime | `#bfff33` | plum `#2e1246` | 13.6 |
| Orange | `#f75026` | ink `#1b1b1e` | 5.0 |
| Violet | `#a08bf5` | night `#242437` | 5.4 |
| Pink | `#f1416b` | ink `#1b1b1e` | 4.7 |
| Blue | `#5b78f5` | ink `#1b1b1e` | 4.5 |
| Green | `#47ff8a` | ink `#1b1b1e` | 13.0 |
| Bone | `#d9d9d7` | ink `#1b1b1e` | 12.2 |
| Black | `#09090a` | cream `#f4f2cc` | 17.5 |

The usual target for small text is 4.5. Bone on lime has 1.2 and is used only for the giant background letters of full screen, where the same name also stands in the bar. White on blue has 3.4 and is used only for very large lyrics.

**Proposed rule:** the record's cover chooses the nearest of these pairs. The cover decides, the palette stays ours. This differs from Editorial, which uses the cover's own colour, and from Y2K Chrome, which uses the service's or one chosen theme.

## Photographs

- An artist photograph is shown in one colour, with a fine dot pattern at the edge where it meets the page. "Original picture" shows it untouched.
- Lettering never covers eyes, nose or mouth. **TAORUS cannot detect faces today.** In the study the place was chosen by hand. In the app the name may cross only the outer edge of the photograph, and the picture is shifted away from it. If too little picture is left, the name stays beside it.
- Covers are never recoloured.
- Videos from Apple Music stay moving and in their own colours. They lie above the page as a native window, so nothing can be drawn over them.

## Graphic language

Cut corner at 45 degrees, one per object. Arrow for "opens". Cross for the corner of a picture. Diagonal stripes. Disc inside a letter. Bar pattern for time. Nothing else is added without a job.

## Three amounts of noise

None, some, full. "Some" is the proposal. It changes stripes, crosses and arrows, never the structure.

## Accessibility

Plain names always present. Focus is a thick frame in the ink colour. Nothing is told by colour alone. Turned text is never the only place for a fact. Reduced motion is described in the [motion specification](EXPERIMENTAL_MOTION_SPECIFICATION.md).

## Open decisions

| | Question | Recommended |
|---|---|---|
| **X1** | Is "every record gets its own sign" the right centre? | Yes |
| **X2** | Colour: pair chosen by the cover, or one pair for the whole app? | By the cover, one pair as option |
| **X3** | Artist photographs: one colour or original first? | One colour first, original one click away |
| **X4** | Player: a plate at the lower left, as in the studies? | Yes. Free placement later |
| **X5** | The two videos on X: can they be sent as a file or recording? | Yes, before the motion is built |
