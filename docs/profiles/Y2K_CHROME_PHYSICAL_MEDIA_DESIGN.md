# Y2K Chrome: physical media design

Status, 2027-01-01: proposal. No layout has been drawn yet.

## 1. The disc is not touched

**The finishes of the vinyl disc stay independent of this profile.** The disc is the record's own pressing. It looks the same in every profile.

| Not changed | Where |
|---|---|
| Choice of finish and colours | `media/finishes.ts`, `media/pressing.ts` |
| How the surface is drawn | vinyl shader in `media/objects/shaders.ts` |
| Saved choices of the listener | settings |

No disc becomes liquid chrome automatically. If a chrome finish is ever wanted, it is an ordinary choice in the finish system, for all profiles.

A check in the prototype compares pictures of the disc before and after: they must be equal.

## 2. What changes

What surrounds the disc: sleeve, spine, inside, poster, photobook, booklet, inserts and the case of a CD.

Two rules come first:

1. **The cover stays the cover.** It is shown whole, in its own colours, without filter or text over it. Foil, film and labels lie beside it or on the outer packaging.
2. **The artist's picture stays recognisable.** No marks on a face, no heavy distortion. The original can always be opened.

## 3. Not one template

The layout follows the record. Several families exist, and the record's colours, number of songs and available pictures choose between them. The choice stays the same each time the record is opened.

| Family | Idea | Suits | References |
|---|---|---|---|
| Specimen | Black, one object, labels in brackets, squares of colour | Dark covers, one strong colour | 5, 3, 7 |
| Identity | Two-colour photograph, crosses, cropped name | Artist photographs exist | 11, 8 |
| Clear case | Transparent layers, red or blue print on film | CDs, short records | 1, 2 |
| Pearl | White, shimmer, serif, thin curves | Pale covers | 6, 9, 13 |
| Collage | Blocks of pixels, strong cuts | Colourful covers | 12, 10 |

## 4. Object by object

| Object | Design | Real content |
|---|---|---|
| Sleeve, front | Cover, whole. Optional clear outer film with print at the edge | Cover from the service |
| Sleeve, back | Song list as a technical table, bars of song lengths | Songs, times |
| Spine | Thin foil line, name in the technical face | Artist, title |
| Inside | One large photograph or large colour field | Photograph with source, credits |
| Poster | One subject, one huge word, much space | Photographs already found by TAORUS |
| Photobook | Full pictures first, data pages between them | Source and author of each picture |
| Booklet | Lyrics large and calm, credits as a list of parts | Lyrics and credits where the service gives them |
| Insert | One card: colour squares, bars, real address as QR code | The same facts as the page |
| CD case | Clear case with visible layers | as above |
| Cassette | Label in the same family. Shell unchanged | as above |

Without facts or photographs the layout uses colour, type and space. It never invents text. No generated pictures.

## 5. What the code needs

Today `media/paint.ts` holds the layouts for all profiles. A profile can only choose a font and a resting position (`MediaStyle`). Proposed: an **optional** set of painters in `MediaStyle`.

```ts
// Proposal. Not in the code yet.
interface MediaStyle { look: Look; print: Print; prints?: Partial<Painters> }
```

- A painter that is missing falls back to the shared one. All other profiles stay exactly as they are.
- Painters draw on a canvas, as now. They know nothing about 3D, services or playback.
- Foil is a second, small mask that says where the paper is shiny. Only this profile provides one.
- Painters load together with the profile, not at start.

## 6. Checks

Records with 1, 12 and 60 songs, long names, other scripts, no photograph, pale and dark covers. Each is looked at. Painting a sheet must not hold up the interface for more than one picture at a time.
