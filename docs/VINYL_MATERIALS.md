# Vinyl materials

How a record gets its look since 0.14.0.0. The rest of the player is described in [PHYSICAL_MEDIA.md](PHYSICAL_MEDIA.md).

![The ten finishes on three invented covers. The third row uses a colour picked by hand.](images/vinyl-finishes.jpg)

## The path from an album to a record

```
album facts -> cover colours -> settings -> seed -> finish -> pigment picture -> grooves and light -> record
release.ts     palette.ts       finishes.ts ------------->   pressing.ts        objects/shaders.ts   objects/vinyl.ts
```

Only two steps know that there are ten finishes: `finishes.ts` decides, `pressing.ts` paints. Everything after them is shared. That is why a new finish needs one more entry in each, and no new material.

**No picture is made by AI and none is downloaded.** All patterns are calculated from noise, angles and shapes.

## What is shared

`pressing.ts` paints one flat picture of the pigment. Its colour says what colour lies there. Its transparency says *how much* pigment lies there: 0.5 is clear vinyl, 1 lets no light pass.

`shaders.ts` turns that into vinyl, for all ten alike:

- grooves with the gaps between songs,
- the light sweep that stays still while the record turns, as on a real one,
- for clear vinyl: what lies behind shines through in the record's colour, and a second look into the depth moves the clouds a little against the surface,
- an edge that takes the pigment's own colour, brighter when the vinyl is clear.

The round label is a separate surface with its own colour. It always stands out from the record.

## The ten finishes

| Finish | How the pattern is made | How it differs from its neighbour |
|---|---|---|
| Solid Color | One colour, opaque | |
| Translucent | One colour, clear vinyl | What is behind the record can be seen. It is deeper in colour at the rim and around the label, where light has more vinyl to cross, and light gathers on the far side |
| Smoke | Noise in several sizes, bent by slower noise, at two depths. The pigment also closes the vinyl | Soft clouds without borders, inside clear vinyl. Marble has borders and is opaque |
| Marble | Noise whose place is moved by other noise, stretched in one direction, with thin veins at the borders | |
| Splatter | A few large splashes that point outward with drops behind them, then fragments, then a few drops. Ground never black | Shapes, not dots. The large ones carry the look |
| Split | Two halves. Two in three are cut clean, the rest ran a little | Two fields |
| Pinwheel | 6 to 12 sectors from the middle, some of uneven width | Straight borders that all meet in the middle |
| Picture Disc | The cover, cut round, not stretched, inside the edge | The only one that uses the cover itself. Without a cover it is not chosen |
| Glitter | Flakes at calculated places with their own size, brightness and angle. A flake lights up only when the light meets its angle | Silver, gold, the record's own colour, or mixed |
| Tri-Color | Broad stripes, stripes that ran, or three fields that curl | Never straight sectors, so it is not a pinwheel |

**Colours.** The most common colour of a cover is not always the best one for a whole record. Strong, not too dark colours are preferred. If a cover has too few different colours, lighter and darker relatives of its own colours are used. A black and white cover gives grey records, not invented colours.

## Settings

Settings, Physical media, Vinyl appearance.

| Choice | What it does |
|---|---|
| **Custom Color** | One plain colour for every record: the main one of the cover, or one that you pick. This is the default of a new installation |
| **Album Color** | TAORUS chooses a finish. Ten cards with a small preview switch each finish on or off |
| **Black** | Plain black, as before |

- **Use for every album** on a card forces that finish. It counts even when its switch is off, because it is your own order.
- **All ten off:** the record gets the Custom Color look. The page says so. A finish that is off is never chosen.
- **Your settings from 0.13 stay as they were.** The new default is only for new installations and after a reset. Records were a choice of two before, and we do not change a choice that someone made.

In the settings file: `custom`, `finish`, `colour`, `finishes`, `always`, in `crates/core/src/settings.rs`. Old files lack the new fields and are still read.

## Always the same record

- **The seed** is a number. All chance comes from it: finish, colours, and every shape in the pattern.
- With "Keep each album's design" on, the seed is made from the album's title and first artist, without accents, signs and words such as "Deluxe Edition". So **the same album looks the same on TIDAL and on Spotify**.
- Each finish draws its own number from the seed, and the highest wins. When you switch one off, only albums that had this finish change. The rest of the collection stays as it was.
- With the setting off, a new seed is drawn when the album has left memory. It never changes while the record is there.
- Designs that were saved before 0.14 are still found and keep their colours.

**Known limit:** if a service names the artist of a compilation differently, the same compilation can look different there.

## Looking at them

`npm run dev`, then <http://localhost:5173/test/sheet/>. The page uses the player's own objects and lights.

| Part of the address | Meaning |
|---|---|
| `covers=night,summer,grey,neon,onetone,pale,black` | Which invented covers |
| `only=smoke,marble` | Which finishes |
| `view=face`, `tilt`, `peek`, `back` | From where |
| `turn=0.3` | Turned by this part of a turn |
| `colour=3fa7d6` | A colour picked by hand |
| `seeds=4` | Four different records of each |
