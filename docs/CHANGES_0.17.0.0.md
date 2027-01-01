# What changed in 0.17.0.0

2026-12-31. The first interface that is not a Default: **Editorial, as a prototype.** Local only, nothing was uploaded.

Choose it in Settings, General, Interface: "Editorial (prototype)". Going back works in the same place, while the music plays.

## What is designed, and what is not

| Part | State |
|---|---|
| Page of an album, playlist or mix | **Designed.** This is what should be judged |
| Places at the top, player line at the foot | First version, needed to use the page |
| Home, Library, Search, Artist | Plain. They work, their design comes later |
| Large player, lyrics, queue, credits | Plain, built from the shared parts |
| Settings, full screen | The shared ones, unchanged |

## The page of a record

**The title is the picture.** `title.ts` tries one to five lines, breaks where a line reads well ("Lady / in Satin", never "Lady in / Satin") and takes the largest size that fits. What stands beside a name, such as "(Deluxe Edition)", becomes small. *Why not plain CSS:* CSS can balance lines, but it cannot choose the size from the words.

**The colour comes from the cover.** `colour.ts` takes four main colours, which TAORUS already found for its records, and makes a field, words, small facts and a second tone for the title. Three rules were added after looking at 100 real covers:

1. A strong colour is calmed, because it fills the whole window.
2. A black or white cover with skin or wood in it stays dark or light. The first try turned many of them brown.
3. Every colour is moved until it can be read: 4.5 to 1 for text, 3 to 1 for the title.

**The cover is whole.** Nothing is written on it. It stays beside the songs while you scroll. Without a cover, the title takes the whole width.

**Movement.** The cover you press travels to its place, the colour opens outward from it, and the title rises. Back sends the cover to where it was, and the page returns to the place you had scrolled to. With reduced motion nothing travels, things fade.

## What was changed outside the new folder

- `profiles/index.ts`: one line for the profile.
- `media/palette.ts`: one new function, `calm`. Nobody else uses it.
- `package.json`: three typefaces, all under the SIL Open Font License.
- One test expected exactly five interfaces. It now checks each one, however many there are.

The Defaults, playback and services were not touched.

## How it was checked

| Check | Result |
|---|---|
| Colours on 100 real album covers | All readable, looked at in one large picture |
| Colours on 375 made-up combinations | All readable (automatic test, stays in the project) |
| Titles: one letter, 34 letters without a space, ten words, Japanese, Cyrillic, Arabic, accents | Looked at, nothing cut off or over the cover |
| 1, 5, 12 and 300 songs, no cover | Looked at |
| 1920 by 1080, 2560 by 1440, 3440 by 1440, 1366 by 768, 1024 by 700, 1080 by 1920, 480 by 900 | Looked at, nothing wider than the window |
| Movement | Slowed down ten times and looked at step by step |
| Every interface with every service, 72 changes | Nothing lost |

This was done in a browser with made-up music. Tests with a real service on Windows are recorded separately in IMPLEMENTATION_STATUS.md.

## Known limits

- Japanese, Arabic and similar titles use a typeface of your computer, so they look different on each system.
- Rare: a title of one very long word stays small, because words are not cut.
- A light or dark choice, and warm paper, are not built yet.
- The shared settings window keeps its dark look.
- There is no separate button for the large player yet. Lyrics and Queue open it.
