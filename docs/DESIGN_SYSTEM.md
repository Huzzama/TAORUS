# Design system

Status: in use for the two default interfaces. Rules draw on [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0) and [impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0).

## Two layers

1. **Foundation**, shared: behaviour, accessibility, slots, spacing logic, state handling. It has no visual style.
2. **Profile**, separate: everything the eye sees and the hand feels.

If changing a profile only changes tokens, it is a theme and does not qualify.

## What every profile must answer

| Question | Example of a useful answer |
|---|---|
| World: what place or material does it come from? | A late-90s listening station, brushed steel and clear plastic |
| Signature: one detail only this profile has | Buttons light from beneath when held |
| Moment: where does the richness go? | The disc tray. Everything else stays quiet |
| Navigation: how do you move? | A rotating dial, not a sidebar |
| Artwork: what is a cover here? | A printed disc label |
| Motion: how do things have weight? | Heavy, damped, mechanical stops |
| Portrait: what is it, not how does it shrink? | A handheld player |

A profile brief is approved before any interface is built. Your Pinterest references feed these answers. We record the principles taken from each reference, not copies of it.

## Foundation rules

- Spacing on a 4 px base. Space inside a group is smaller than space between groups.
- Text contrast at least 4.5:1, also over artwork. Never place text on a cover without a guaranteed readable surface.
- Tabular figures for time and duration.
- Pointer targets at least 24 px, 40 px for primary playback controls.
- Visible focus in every profile, styled to fit it.
- Playing, paused, loading, limited, offline and error states are designed in each profile.
- Avoid default AI-interface habits: purple gradients, glow on everything, glass without reason, pill badges, emoji icons. A profile can use any of these if its world calls for it.

## Colour themes

A theme belongs to a default interface and changes its colours only. Layout, type, shapes and motion are the interface's identity and stay. Later visual profiles bring their own colour systems.

- A theme is a background and an accent (`ui/src/lib/theme.ts`). TAORUS works out seven steps of ground, words, quieter words, the accent for words, the accent for buttons and what stands on it.
- An interface writes each of its own colours with a theme colour before it: `background: var(--t2, #1f1f1e)`. Without a theme the second one is used, so the original look cannot drift.
- A background of middle brightness is moved until words can be read on it, and the listener is told.
- Large players and coloured heads lie on a cover or its colour. They carry the class `onpicture` and stay as drawn. On a light page, a cover lends only a little of its colour.
- TIDAL, YouTube Music and Apple Music draw their main buttons in the colour of words. They keep that in a theme. Deezer and Spotify use the accent.

## Artwork

- Colour extracted from covers is corrected for contrast before use.
- Every artwork treatment checks the provider's policy. Where transformation is not allowed, the cover is shown whole and still.
- Procedural vinyl takes a palette and texture seed from the cover, so a record always looks the same. Candidate techniques: spectral.js for pigment mixing, glsl-studies for surfaces.

### Playlists without a cover

A 2 by 2 collage of the first four track covers, in reading order. It is one picture: the outer corners follow the profile and there are no gaps inside.

| Covers available | What is drawn |
|---|---|
| 4 or more | The first four |
| 3 | The three, and the first again |
| 2 | Two on the diagonals |
| 1, or four of the same | That cover, whole |
| None | The profile's empty cover |

A cover that does not load is passed over and the next one takes its place.

## Music videos

- Thumbnails are wide, 16 by 9 on YouTube Music and 3 by 2 from TIDAL cut to 16 by 9. Songs stay square, so the shape tells them apart before you read.
- The film takes the place of the cover on the player page. Nothing is drawn over it there.
- In full screen the controls sit on a bar below the film and leave after a few seconds without movement.
- While loading, the thumbnail stays with a quiet indicator. An advert is named as one.
- "Song" and "Video" appear only when the service offers both.
- Keys: F for full screen, Escape to leave, Space for play and pause, arrows to seek.

## Records, CDs and cassettes

| | TIDAL Default | YouTube Music Default |
|---|---|---|
| Record | On a slipmat in front of its sleeve, with a needle | Half behind its sleeve, no needle |
| Print | Hanken Grotesk, heavy | Figtree |
| Full screen | In front, with a needle | In front, without a needle |

- Vinyl is black by default. "From the cover" gives solid, translucent, splatter, stripes, marble or dots.
- Prints use one of a few fixed layouts, four colours of the cover and the profile's typeface. Text on them keeps a contrast of 4.5:1.
- The objects carry the colour. The controls below them are plain text.
- A click on an object does what the hand would do. Every action also has a button, and the arrow keys turn pages when the row of buttons has the focus.

## The two default interfaces

Goal: a TIDAL or YouTube Music user feels at home within seconds.

| Keep | Change |
|---|---|
| Information hierarchy, navigation model, browsing patterns | Name, logo and app identity are ours |
| Density, dark setting, position of the player | Our own icons, type choice and drawn details |
| Familiar keyboard shortcuts and gestures | No proprietary fonts, icons or copied assets |
| Required attribution to the source | No suggestion of endorsement |

Working names: "TIDAL Default" and "YouTube Music Default". Public names should probably not use the trademarks. The study below was made on 2026-12-27, with both sites signed out.

| | TIDAL | YouTube Music |
|---|---|---|
| Frame | Fixed left menu, floating back and forward buttons, search at the top | Search across the top, short left menu |
| Album | Wide header over blurred artwork, then a table | Not captured on the site. Ours keeps the cover beside the list |
| Covers | Square corners | Slightly rounded corners |
| Player | Not seen, it appears only during playback. Ours puts the cover left and controls in the middle | Controls left, song in the middle, progress along the top edge |
| Now playing | Not seen | Page inside the frame, with tabs |

**What is ours:** the name, the mark (a ring under two horns), every icon, the typefaces (Hanken Grotesk, Figtree, and for Deezer Default Inter with Archivo) and the accent colours (amber, coral and violet).

### Apple Music Default, 0.9.0.0

One quiet ground (#1f1f1f), a column of places a little lighter than it, and the player floating over the page. The system's own typeface on a Mac, Inter elsewhere. Light blue (#7cc3ee), as in the screenshots, marks symbols and switches. Actions are white.

- The page of an album, playlist or artist colours the whole window, darkened so white words stay readable. It returns to grey on the way out.
- An artist's wide picture fades into that colour. The newest record stands beside the top songs.
- Songs outside an album or playlist run in short columns that scroll sideways, the way covers do.
- Lyrics and queue slide in from the right. Lines that are not sung yet are out of focus, and sharp again under the pointer.
- The large player takes the whole window, with a blurred cover behind it.
- In portrait, places lie over the page and open on request.

### Spotify Default, 0.8.0.0

Dark panels (#121212) on black, 8 px apart: library, page, and what plays. Figtree, up to weight 900 for the names in the heads. Green (#3fd46f, ours) means playing or switched on, and nothing else. Text and the chosen filter are white.

- The head of an album or playlist takes the colour of its cover and fades into the page. Artists with a wide picture show it instead.
- Rows change their number into a play button under the pointer. The bar with the name appears once the head has left.
- Lyrics cover the page only, so the library and the queue stay usable. The large player covers all three panels.
- On a window up to 980 px wide, an open side panel folds the library. In portrait, library and queue lie over the page and open on request.
- Every colour is a variable of the shell, ready for colour themes.

### Deezer Default, 0.7.0.0

Built from the owner's 40 screenshots of 2026-12-29. The rules are in [VISUAL_REFERENCES.md](VISUAL_REFERENCES.md).

| Part | Form |
|---|---|
| Colours | Light only: white page, pale violet side bar and player bar, two violets, `#963ff6` for surfaces and `#7f2bd6` for text |
| Titles | Archivo, narrow and heavy. All other text is Inter |
| Side bar | Home and Explore, library, playlists. Folds to pictures and stays folded |
| Search | Field in the header with a floating list. Results in tabs, with a best result beside its songs |
| Songs | Table with cover, artist, album and time. A violet disc with a moving wave marks the song that is on |
| Artist | Tabs. The overview has numbered top songs on a pale card, with playlists and similar artists beside it |
| Player | One bar over the full width. Queue and credits open on white, lyrics on one calm colour from the cover |
| Settings | A white window with tabs along the top |
| Portrait | Side bar becomes a row of tabs at the bottom |

Left out because Deezer's page did not give TAORUS the data, or the function does not exist yet: popularity, the date a song was added, sorting, pinned items, the microphone on songs with lyrics, tick boxes for several songs, translations, normalising volume, podcasts.

### Search, from the owner's screenshots of 2026-12-28

| | TIDAL Default | YouTube Music Default |
|---|---|---|
| Box | Pill at the top right, wider while in use, white outline | Rectangle at the top left, always wide |
| Menu | Separate raised card below the box | One black sheet joined to the box |
| Text emphasis | The part you have not typed is bold | The part you typed is bold |
| Direct matches | Larger covers, round artists, three-dots menu on each row | Compact rows with type, artist and plays |
| Full results | Filter pills, then one mixed list | Filter chips, a wide "top result" card, then rows |

Shared behaviour: arrow keys move and fill the box, Enter searches or opens, Escape closes and restores your text, a second Escape clears. Loading, empty and failed states each have their own message.

The same screenshots shaped the side-menu playlists in both, TIDAL's tile rows and tinted player, and YouTube Music's centred controls.

## Shared behaviour in both defaults

Behaviour is shared, looks are not. Each profile sets the colours, corners and type through its own tokens.

- **Menu:** right-click or the three dots on any song, cover or header. It lists only what the item and service support, in the service's own words ("Like" on YouTube Music, "Save to collection" on TIDAL).
- **Reordering:** drag the grip in the queue or in your own playlists. "Move up" and "Move down" in the menu do the same from the keyboard.
- **Lyrics:** timed lines follow the song, and clicking a line jumps there. Scrolling by hand pauses the following.
- **Portrait:** opening the player on YouTube Music Default gives the bottom bar every control, since the cover and title are already on screen.
- **Failure:** a change appears at once. If the service refuses, it is put back and the reason is shown.

## Component documentation

Each shared component gets a dimensional drawing (sizes, gaps, radii, layers) in the style of the [dimensional-drawing](https://github.com/enesozturk/dimensional-drawing) reference.
