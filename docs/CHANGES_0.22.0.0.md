# What changed in 0.22.0.0

2027-01-01. Editorial, designed again. Nothing else changed: same playback, same services, same other interfaces.

![Home, a record, the library and the lyrics](images/editorial-0.22.jpg)

*Made-up covers and names.*

## Why

Only the page of a record had been designed. Home, artists, the library and the large player were plain lists, with a dark bar under every page. Working on Y2K Chrome showed what was missing: one idea has to rule every page, also the player. Editorial already had that idea on paper, "every record is an issue". Now the whole window follows it.

## What is new

| Part | Before | Now |
|---|---|---|
| Player | A dark bar at the bottom | The **spine** of the issue, at the left. Cover, name of the song along it as on a book, and all controls. It wears the colour of the song and gets darker from the top as the song plays. In a narrow window it lies at the foot |
| Home | A heading and equal lists | The first three things the service shows, each on its own colour. The name of the first is the headline |
| Artist | A round picture beside a name | The photograph, or Apple's moving picture when that source is on, over two thirds of the page. The name fills the width in the narrow heavy cut of Archivo. The first songs stand beside the photograph |
| Sections | All the same | Three layouts take turns: three covers that get smaller, a dark page with one cover and an index, and the three covers the other way round |
| Library | A grid | A register: names in Bodoni to run down, and the cover of the one you point at |
| Search | Equal results | What you wrote as the headline, and the first result large |
| Large player | One page | A spread: the song and its record on colour, queue and credits on paper. Where the colour is light, the second page is dark |
| Lyrics | A small list | They take the larger page and are set like a poster |
| Full screen | The shared black one | Its own: one colour, the name of the song, and the record |

## How it works

- **No new engine and no new font.** The narrow heavy letters are the same Archivo file at another width. Records, lyrics, queue, menus and settings are the shared parts.
- **Colours** still come from `issue()` in `colour.ts`, which keeps titles at 7 to 1 and small facts at 4.6 to 1 against their ground. Home asks it three times, once for each block.
- **The spine that fills** is one layer that only changes its scale. The browser keeps the picture of it and does not paint the spine again.
- **The slider that runs downwards** is the shared `Slider` with the new switch `down`. It is still a real slider: the arrow keys and a screen reader work.
- **Covers that rise while you scroll** use the scroll itself as their clock (`animation-timeline: view()`), so no script runs. Where a browser lacks that, they simply stand.
- **A film in full screen** lies above our page and nothing can be drawn on it. So there the player lies under the film and not beside it.
- **The mouse in full screen:** a mouse that rests on the spine does not keep it open.

## How it was checked

In a browser, with made-up music: every page looked at in 1536 x 900, 1000 x 640 and 720 x 1100, three of them in 2560 x 1440. Clicking and keys on the spine, full screen and back, a stand-in for a video. `npm run check`, 333 tests, and 84 changes of interface over 490 views in which the music went on.

**On Linux, after the release:** the released AppImage was opened with real covers from YouTube Music, signed out. It showed one fault that no check before could show, because they all ran in Chrome: the name on the spine was unreadable. Linux and macOS draw with WebKit, which ignores `writing-mode` inside a `<button>`. In 0.22.0.1 the line is written level and then turned by 90 degrees, which every engine can do. Home, library, search, an artist, the large player and the full screen were then looked at in WebKitGTK with made-up music. The lesson: a new look is checked in both engines before it is released.

**Not checked here:** real covers and signed-in accounts, long listening, and a graphics card. Pages with very bright photographs behind an artist's name should be looked at with real artists.
