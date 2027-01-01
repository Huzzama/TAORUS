# Y2K Chrome: design brief

Status, 2026-12-31 (local time): **approved, and built as a prototype in 0.19.0.0.** Local only. What was built and how it differs from this text: [CHANGES_0.19.0.0](../CHANGES_0.19.0.0.md).

Related: [references](Y2K_CHROME_REFERENCE_ANALYSIS.md), [materials](Y2K_CHROME_MATERIAL_SYSTEM.md), [hearts](Y2K_CHROME_HEART_SYSTEM.md), [motion](Y2K_CHROME_MOTION_SPECIFICATION.md), [physical media](Y2K_CHROME_PHYSICAL_MEDIA_DESIGN.md), [plan](Y2K_CHROME_IMPLEMENTATION_PLAN.md), [studies](y2k-studies/README.md).

## 1. Identity

**Every page is a poster that works.** The chrome object is not placed on a page. It is the page, and the controls and the music hang on it.

What the references have, and the first sketches lacked:

| Soul | Rule |
|---|---|
| The object rules the picture | It fills half of the window or more, and is cut off by the edges |
| Depth | Ground, picture, huge title, chrome, then controls. Chrome passes in front of the title |
| Lettering is an image | Letters of different worlds in one word |
| One loud colour | Each page has its own ground and one sharp accent |
| Dirt and light | Grain, glow, hard highlights. Never clean and even |
| Extremes | Gigantic beside tiny. No rows of equal cards |

**The rule that makes it ours: every mark measures something.** Posters of this era are full of barcodes, codes and coordinates that mean nothing. Here the same marks carry real facts about the music.

| Mark | What it shows |
|---|---|
| Thorns of the spine | One for each song, as long as the song |
| Barcode, on packaging | One bar for each song, as wide as the song is long. No digits |
| Colour squares with codes | The colours found in the cover |
| Coordinates | The place in the song, in the list or on the page |
| Labels in brackets | (12 songs) (48 min) (24-bit 96 kHz), only when the service sends them |
| QR code | The real address of the record at the service. Otherwise there is none |
| Cross marks and frames | The corners of the thing being looked at |

Authored words such as "(quiet)" may appear as decoration. They never look like a fact about an artist, a record or a person. A missing fact leaves no empty label.

**Not this:** grey gradient buttons, random neon, frosted cards everywhere, a science-fiction dashboard, a heart icon repeated on each page, filler text.

## 2. Four languages and the job of each

| Language | Job | Where |
|---|---|---|
| Liquid chrome | The sculpture, and the one main action of a page | Heart, companion forms, Play |
| Liquid hearts (all liquid objects) | The identity of each page | One per page |
| Holographic glass | Holding things that are laid over others | Song list, menus, queue |
| Cyber chrome | The technical layer | Labels, marks, player bar |

Lists and lyrics stay flat and calm inside the wild picture. Chrome is only strong beside something that is not chrome.

## 3. The pages drawn so far

| Page | Object | Ground, accent | Idea |
|---|---|---|---|
| [Home](y2k-studies/home.jpg) | Web with pointed ends, a blue liquid web behind | White, electric blue | The web holds the records |
| [Album](y2k-studies/album.jpg) | Spine | Cobalt, acid yellow | One thorn for each song. Scrolling a long record moves along the spine |
| [Artist](y2k-studies/artist.jpg) | Two wings of blades | The artist's picture in orange and black, lilac | Blades pass in front of the picture and the name, never over the face |
| [Player](y2k-studies/player.jpg) | Claws and tubes | Black, violet | The claws hold the record. The tubes lead to what comes next |

### The player has no bar

The rectangle at the bottom is gone. The player is a chrome creature: **three rings** for back, play and forward, and **a long blade that is the time**. Light runs along the blade to a star, which is the place in the song.

- It is the same creature on every page, in the colours of that page. It may sit in another place and bend differently.
- It is a real control: large click areas, keyboard, a name for screen readers, readable title and time beside it.
- Opening the player lets the claws grow out of it around the record.
- Volume, queue and lyrics open from its thorns. This is not drawn yet.

## 4. Colour

Each kind of page has its own ground and accent, as in the table above. Calculated from the flat colours:

| Pair | Contrast |
|---|---|
| White on cobalt | 11.1:1 |
| Acid yellow on cobalt | 9.7:1 |
| Black on acid yellow | 17.6:1 |
| Black on white | 17.4:1 |
| White on electric blue | 6.9:1 |
| Black on lilac | 11.2:1 |
| White on black | 20.4:1 |
| White on violet button | 3.7:1 |

Over 3D or a picture the contrast is measured again in the image. Where chrome would pass under small text, the text gets a slanted plate. The violet button needs a darker tone before small white text may stand on it. Other palettes are options of this profile. An album page may take its ground from the cover.

## 5. Typography

**Mixed lettering.** One word is built from letters of several fonts: blackletter, heavy techno, Bodoni, pixel, thin wide. It is live text, so every record gets its own word without anybody drawing it by hand.

| Role | Fonts |
|---|---|
| Mixed lettering | UnifrakturCook, Stalinist One, Bodoni Moda, Silkscreen, Michroma |
| Navigation and short labels | Michroma |
| Lists, buttons, lyrics | Saira |
| Times and facts | Martian Mono |

All are OFL-1.1. [Compared fonts](y2k-studies/fonts.jpg).

- The mix comes from the record itself, so the same record always gets the same word.
- The plain name is always there for screen readers, and is shown in plain type when the mix is hard to read.
- Names these fonts cannot write, for example in Korean or Arabic, need one strong font of that script. To be chosen and tested.
- An artist's **own lettering** always wins over ours.

## 6. Pictures of artists

TAORUS already receives, for many artists, a **silent moving picture** and **the artist's own lettering** from Apple's public pages. Both work with every service, when the artist is matched with certainty.

1. The moving picture fills the window, in two colours with grain.
2. The artist's lettering stands on it, huge.
3. Chrome passes in front of both. This is possible because these films play inside our page. Music videos are different: they lie above it.

Rules:

- The lettering keeps its form and its own colour. It is the artist's mark and is not turned into chrome.
- Chrome never crosses eyes or mouth. TAORUS cannot find faces today, so blades keep to the edges.
- A switch shows the picture without treatment. Covers are never treated.
- In an earlier count 7 of 13 well-known artists had a film, and 7 of 13 had lettering. The page must be as strong without them: photograph and mixed lettering, as in the sketch.
- Apple does not document these pictures. They can disappear.
- Moving covers of records can be used the same way, but only while Apple Music is the active service.

## 7. Background environment

One slow 3D scene stays for all pages. Its chrome lies between the title and the controls, and clicks pass through it. Changing page changes its arrangement and light, not the room. Small text never lies on it without a plate. Details are in the [motion specification](Y2K_CHROME_MOTION_SPECIFICATION.md).

## 8. Pages still to draw

| Page | First idea |
|---|---|
| Library | Ribbons that turn through space, with records along them |
| Search | A burst of points around one huge line to write on. Results sit at the ends |
| Lyrics | A stretched liquid wave. The line being sung lies calm in front |
| Settings | One small splash in a corner. Lists stay plain |
| Full screen | The camera inside the chrome, the record in the middle |

Tall windows are composed on their own: sculpture at the top, title across, list below.

## 9. Physical media

Sleeves, posters, photobooks, booklets and inserts get layouts of this profile. **The finishes of the vinyl disc do not change.** See [physical media](Y2K_CHROME_PHYSICAL_MEDIA_DESIGN.md).

## 10. Always true

Playback, services and the queue are shared with every other profile and are not touched. Default interfaces do not change. Everything works by keyboard, without 3D, and with reduced motion.
