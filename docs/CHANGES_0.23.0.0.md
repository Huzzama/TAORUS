# 0.23.0.0: the Experimental prototype

This is the prototype of the third visual profile. It is a complete interface, but the first one, so that the direction can be judged in the real app. Choose it in **Settings, Appearance**. The direction is in the [design brief](profiles/EXPERIMENTAL_DESIGN_BRIEF.md).

## What was built

| Part | What it does | Where |
|---|---|---|
| **Signs** | Turns a name into a shape that fills its box | `sign.ts`, `Sign.svelte` |
| **Colours** | Eight pairs. The cover of a record chooses the nearest | `colour.ts`, `dress.svelte.ts` |
| **Player plate** | One plate with a cut corner. The bars are the timeline | `Plate.svelte`, `Timebar.svelte` |
| **Album** | Sign on its side, songs, cover | `Album.svelte` |
| **Library** | A wall of signs, or covers, or a list. The choice is remembered | `Page.svelte`, `Wall.svelte`, `Tile.svelte` |
| **Full screen** | The song's name fills the window behind the record | `Full.svelte` |
| **Home, Artist, Search, large player, lyrics** | First versions, so that no part of the app is missing | `Front.svelte`, `Artist.svelte`, `Player.svelte` |
| **Movement** | Pages push each other. A record comes in three pieces, and its sign flies and turns | `Pages.svelte`, `Album.svelte` |

Everything is in `ui/src/profiles/experimental/`, plus one line in `ui/src/profiles/index.ts`. Playback, services, search, lyrics, the queue and the 3D records are the shared ones. No other profile was changed.

## How a sign is made

1. The name is cut into lines by the code that Editorial already uses (`lib/title.ts`).
2. Each letter is a small table of three by five fields, filled or empty. `A` is `111/101/111/101/101`.
3. The fields become rectangles. They stretch until the line is as wide as the box. Outer corners are round or cut at 45 degrees, and the record's number decides which.
4. Accents are shapes of their own. The letter below becomes a little shorter to make room.
5. All of it is written as one path, which the browser draws like a picture. There are no fonts and no image files involved.

**Why a table and not a font:** a font keeps the proportions of its letters. Here every letter has to change its width and height separately and still keep even slits. Counting does that, and it can be tested without a window.

**When a name cannot be written,** for example in Japanese, the function returns nothing and the heaviest ordinary letters are used in the same box. An accent is never left out. The plain name always stands beside a sign, and a screen reader only gets the plain one.

## What keeps it light

- No shader, blur or second 3D scene. The record is drawn by the same code as in the other profiles.
- A tile only draws its sign when it comes near the window. With 500 playlists, 21 signs exist after opening.
- The colours of a cover are measured once and kept. Four are asked for at a time.
- Nothing moves while a page rests, except the timeline and the record.
- "Reduce motion" turns all movement off.

## How it was checked

| Check | Result |
|---|---|
| Automatic tests | 339 passed, 6 of them new: every letter, digit and accent has a shape, nothing leaves its box, every pair of colours can be read |
| Changing interfaces | 560 pages and 96 changes with made-up music: nothing got lost, no interface stayed behind in memory |
| Looked at in Chrome | Home, library, album, artist, search, lyrics, queue and full screen, in landscape, ultrawide, vertical and small windows. Made-up music |
| Looked at in WebKitGTK, the engine of Linux | Home, album, large player and full screen, without a graphics card |
| Pressed | Keys, timeline, arrow keys, sound quality, a sign to its page and back, the right-click menu, full screen and back |
| Names | Long ones, accents, and a Japanese one |
| Movement | Stopped at single moments and looked at. Not judged as a film on a real screen |

Cost beside Editorial, in one run of a test browser without a graphics card, with flat covers. It says which of the two is heavier there, and nothing about a real computer:

| | Editorial | Experimental |
|---|---|---|
| Work while the library rests and music plays | 15.2 ms each second | 12.9 ms each second |
| Memory of the page's own code after eight page changes | 6.7 MB | 7.2 MB |
| Stops over 50 ms in eight page changes | 4, the longest 65 ms | none |

Two faults were found this way and corrected. The panel for the sound quality was caught inside the player plate, because a moved element becomes the frame for everything placed in the window. And in a small window the lyrics had no height.

## What is not done

- It has not been used signed in with a real account, and not on a real Linux computer. macOS was not checked.
- Packaging (sleeve backs, posters, booklets) still uses this profile's font only, not its signs.
- Options for colours, photographs and the amount of decoration are planned and not there yet. The library's view is the first option.
- The movement is our own proposal. The two reference videos could not be opened.
