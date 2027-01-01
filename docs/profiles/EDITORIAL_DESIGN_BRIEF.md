# Editorial: design brief

Status, 2026-12-31: **direction approved by the owner, with colour from each record.** Based on the owner's brief and the 13 references. The album page exists as a [prototype](../CHANGES_0.17.0.0.md). Drawings are in [editorial-studies](editorial-studies/README.md).

**Since 0.22.0.0 the whole interface is built.** Where it differs from this brief, for example the player as a spine instead of a thin line, [the changes](../CHANGES_0.22.0.0.md) count.

Companions: [reference analysis](EDITORIAL_REFERENCE_ANALYSIS.md), [screens](EDITORIAL_SCREEN_SPECIFICATION.md), [motion](EDITORIAL_MOTION_SPECIFICATION.md), [implementation plan](EDITORIAL_IMPLEMENTATION_PLAN.md).

## The idea

> Editorial is about attention. Every element has a purpose. Every composition tells you where to look.

**Proposed thesis: every record is an issue.** A magazine keeps its grid, its typefaces and its manners from issue to issue, while the cover, the colour and the pictures change completely. In TAORUS the album you open is the issue. Home is the newsstand, an artist is the feature article, lyrics are the poster, and full screen is the cover.

This gives one rule for every question that follows:

| Constant, so it is one application | Changes with the music |
|---|---|
| Grid, margins, places of navigation and player | The large field of colour |
| Which typeface means what | The size and break of the title |
| Paper, ink and one signal colour | The photograph and its crop |
| How things move | What is allowed to be loud |

## How it differs from the Default interfaces

| | Defaults | Editorial |
|---|---|---|
| Aim | You feel at home, coming from the service | You look at the music first |
| Frame | Side bar, page, player bar | No side bar. Three words, a page, a thin player line |
| Home | Equal shelves of equal tiles | One lead story, two or three smaller ones, then lists |
| Titles | One family, a few sizes | The title is the picture. A very large size beside very small facts |
| Covers | Tiles everywhere | One cover large, the rest as words with small covers |
| Colour | Grey ground with an accent, or a tint | Whole fields of colour from the record |
| Settings | Tabs, rail, panel | A contents page, read like the rest |

The services, playback, library, search and all data stay shared. Editorial changes no Default.

## Confirmed

By the owner, in the brief:

- Editorial comes first. No other profile is developed meanwhile.
- One clear focal point on every screen. Generous space is allowed only when it guides the eye.
- Two main colours, and a third that contrasts and is used rarely.
- Several typefaces with clear roles, and dramatic sizes.
- Large photographs, asymmetry and overlap, on a strict grid.
- Lyrics and the physical object each get a screen where they lead.
- Movement connects states. No hard cuts and no flashing placeholders. Reduced motion is respected.
- Fonts may be packed into TAORUS when their licence allows it.
- Desktop first: 1080p, 1440p, ultrawide, vertical, and any window size.

Decided earlier: one profile for all services, own colours as options, change of profile without interrupting the music.

## Proposed: colour

The owner asked for cream, off-white, orange and terracotta to be explored, and for an answer to "constant or different per screen". Three routes are drawn in [colour.jpg](editorial-studies/colour.jpg).

| | Ground | Large field | Signal | Verdict |
|---|---|---|---|---|
| 1. Warm paper | Cream `#efe5d3` | Terracotta `#b34a24`, constant | The same | Beautiful, but see the warning |
| **2. Neutral paper** | `#ecebe7`, ink `#141312` | **From the record** | Vermilion `#e2331b` | **Recommended** |
| 3. Dark room | `#141312`, words `#ecebe7` | From the record | `#ff5a3d` | The dark version of 2 |

**The warning.** One of the design guides this project follows, impeccable, names "warm cream ground, high-contrast serif display, and a terracotta or signal-red accent" as the first look that AI-made interfaces fall into. The brief says that Editorial must not feel like that. Neutral paper with colour from the record keeps the warmth for the records that are warm. Cream with terracotta can stay as an option in the profile, because options were already agreed.

Rules, for either route:

1. **Two colours and a signal.** The ground, the field, and vermilion. If the record itself is red, the signal becomes paper or ink, so it never competes. The album study does this.
2. **The signal has two jobs:** what is playing now, and the lead title on Home. It never decorates.
3. **Contrast is computed.** Small text 4.5 to 1. Display type and large symbols 3 to 1. A colour from a cover is moved until that holds. The shared code in `media/palette.ts` already does this.
4. **Vermilion on neutral paper measures 3.7 to 1.** Good for large type, not for small. Small signal text uses `#c42813`, 4.8 to 1.
5. **No gradients between hues.** Only full screen may use a quiet blur of the cover, as the brief allows.

Checked by calculation: ink on paper 15.6, paper on record red `#b02e1e` 5.5, ink on it 3.1, paper on grey-green `#626a5b` 4.9, ink on it 3.3.

## Proposed: type

One typeface for each kind of thing, so the letters say what you are looking at. Drawn in [type.jpg](editorial-studies/type.jpg).

| Speaks for | Typeface | Where |
|---|---|---|
| **Records and songs** | Bodoni Moda | Album titles, song title in full screen, lead story |
| **Voices** | League Gothic, or Anton | The poster name of an artist, the line being sung |
| **People, calmly** and headings | Archivo, wide | Names on calm pages, section headings |
| **Reading** | Source Serif 4 | Biographies, notes, lyrics around the current line |
| **Interface** | Archivo | Navigation, lists, buttons, settings |
| **Facts** | Courier Prime | Numbers, years, durations, quality, sources |

Six roles, five families, one of them in TAORUS already. That is a lot. It works only while each keeps to its job. If one has to go, Courier Prime goes first and Archivo takes the facts.

- **Sizes jump.** Display from about 120 to 700 px at 1440p, then almost nothing until 34 px, then 16 to 24 px. The missing middle is what makes a page look edited.
- **Thin strokes.** Bodoni's hairlines disappear at small sizes and over photographs. The drawings showed it. Its optical-size axis fixes that: a sturdy cut below 48 px and over pictures.
- **Sentence case.** Capitals only for the voices, never for small labels.
- **The artist's own lettering** (from Apple's artist page, when switched on) may replace the drawn name. The real name stays in the page for screen readers, as today.
- **Every word stays text.** Nothing is turned into a picture.

### Licences, checked one by one

Read on 2026-12-31 in Google's own font repository and in the font packages.

| Typeface | Licence | Alphabets | Size, Latin |
|---|---|---|---|
| Bodoni Moda | SIL OFL 1.1 | Latin, extended | 47 kB, italic 56 kB |
| League Gothic | SIL OFL 1.1 | Latin, extended, Vietnamese | 11 kB in one width |
| Anton | SIL OFL 1.1 | Latin, extended, Vietnamese | 20 kB |
| Archivo | SIL OFL 1.1 | Latin, extended, Vietnamese | 103 kB, already used |
| Source Serif 4 | SIL OFL 1.1 | Also Cyrillic, Greek | 128 kB |
| Courier Prime | SIL OFL 1.1 | Latin, extended | 18 kB |

All may be packed and distributed with TAORUS when the licence text travels with them. No font from DaFont is used.

**Limit:** only Source Serif 4 has Cyrillic and Greek, and none has Japanese, Korean, Arabic or Hebrew. For such names each role needs a system typeface with a similar voice, and the layout must hold with it. This has not been drawn yet.

## Proposed: grid and pictures

- **Twelve columns** over the whole window, with margins of 2.5 % of its width. No maximum width on the left. Text columns have one, so lines stay readable.
- **Unequal on purpose:** 5 to 7, 8 to 4, 4 to 8. Never two equal halves, except the two pages of an artist.
- **Sizes follow the window,** so 1440p shows a larger page, not the same page beside an empty area.
- **Photographs** may be cropped, run off the edge, cross columns and carry type.
- **Covers stay whole.** No crop, no words over them. The cover is the artist's own work, and TIDAL's guidelines ask for the same.
- **Figure in front of letters,** as in references 6 to 11, needs a cut-out figure. TAORUS has none, and AI cut-outs of real people would be wrong at the edges too often. Drawn alternative: on a photograph with a dark ground, light parts of the picture cover the letters. It works when only hair or the edge of a head meets the letters ([portrait study](editorial-studies/artist-portrait.jpg)). Across a face it failed and tinted the skin, so the rule is **no letters through a face**.

## Not allowed

Barcodes, stars, coordinates, issue numbers and other print decoration without meaning. In the references they are atmosphere. In a player, a small line of text promises information, so ours always holds a real fact: year, label, duration, quality, source. If a service gives no fact, the line is absent.

Also not: worn-print textures over text, stretched letters, cards with round corners, equal tile grids, invented quotes, invented recommendations.

## Decisions

On 2026-12-31 the owner approved the direction with colour from each record (E1, E2) and a prototype of the album page (E5). E3, E4 and E6 are open and come with their screens.

| | Question | Recommended |
|---|---|---|
| E1 | Is "every record is an issue" the idea? | Yes |
| E2 | Colour: constant warm paper, or neutral paper with colour from the record? | Neutral, with warm paper as an option |
| E3 | The voice of an artist page: quiet, poster or colour field? | Poster when a good photograph exists, colour field otherwise |
| E4 | A full-screen player of its own? | Yes. The shared one cannot carry this |
| E5 | Which screen is prototyped first? | Album, then its way into full screen |
| E6 | Light by day and dark by night as an option? | Yes, manual at first |

## Still open, not blocking

- Are more references coming? The brief speaks of 10 to 20 or more.
- Typefaces for alphabets that the chosen ones lack.
- How loud movement may be when nobody touches anything. Proposed: only the record turns.
