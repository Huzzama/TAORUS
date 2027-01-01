# Visual references for the new interfaces

All three sets are here. The owner named the last batch of each set on 2026-12-29, so the collection counts as complete and the design may start: Deezer, then Apple Music, then Spotify. Images may show personal details. Those stay out of this file, the code and the test data.

| | Deezer | Apple Music | Spotify |
|---|---|---|---|
| Images received | 40 (three blocks, 2026-12-29) | 32 (two blocks, 2026-12-29) | 32 (three blocks, 2026-12-29) |
| The owner says it is complete | Yes, 2026-12-29 | Yes, 2026-12-29 | Yes, 2026-12-29 |

Mark each area with the number of images that show it.

| Area | Deezer | Apple Music | Spotify |
|---|---|---|---|
| Navigation | 34 unfolded, 3 folded | 29 | 32 |
| Home and Explore | 3 for Home, below the top, **not** Flow; 1 for Explore | 1 Home, 1 New, 1 Radio, 1 radio episode | 2 |
| Search | 5 for all results, 8 for one kind | 1 categories, 4 results | 1 results, 1 Browse all |
| Suggestions while typing | none seen; results appear while typing | 1 | 1 |
| Artist | 7, the whole overview and its menu | 9, the whole page | 2, top of the page only |
| Album | 3, stopped and playing | 2, top and bottom | 2, top of the page |
| Playlist | 2, one for favourite songs | 2, top and end, and 1 for favourite songs | 3 |
| Library | 1, playlists | 5: recently added, artists, songs, albums, playlists | side list, wide and narrow, 1 more close up. **Not** the full view |
| Queue | 2, one with songs | 1 | 1 |
| Large player | the queue and lyrics views | 2, both with lyrics | 5 for a song, 3 for a video podcast |
| Player bar | 40 | 30, stopped and playing | 32 |
| Lyrics | 1 | 3: 1 side panel, 2 full window | 2, and the small preview |
| Settings | 4, account pages | **none** | 3 |
| Menus on songs | 1, and 1 on an artist | 2, and 1 on an artist | 1 |
| Small pop-up panels | 3: sound, account, more | **none** | 1, account menu |
| Hover states | **none** | 1 card, 1 row | 2 rows, 2 tooltips |
| Movement | **none**, still pictures only | **none**, still pictures only | **none**, still pictures only |
| Narrow window | **none** | **none** | **none** |

## Spotify: what the images show

Web player, Free account, about 1300 by 855 pixels.

**Structure**

- Black window. Rounded dark panels stand on it with a gap of about 8 pixels: library, page, and a right panel for the current song or the queue. The right panel closes to a thin strip with an arrow.
- The library has two widths: a list with names, and a column of pictures only.
- Top bar: round Home button and a wide pill for search, with Browse at its end. Home is filled when it is the current page. The field takes a white outline when in use.
- Player bar on the black, without a panel: song on the left, controls and time in the middle, lyrics, queue, devices, volume, small player and full screen on the right.

**Rules that make it recognisable**

- One green, for playing and for "on" only. The main play button of a page is large, round and green. The one in the player bar is white.
- An open panel turns its button green, with a dot below it.
- The page takes its colour from the artwork and fades to near black. The bar that stays when scrolling keeps that colour, with the play button and title.
- Very large, heavy, tight titles on artist, playlist and podcast pages. Everything else is small and calm. Grey for the second line.
- Artists are round, everything else is square with slightly rounded corners.
- Pills for filters. The chosen one is white with black text.
- Home starts with eight flat tiles in two rows, then shelves that fade out at the right edge.
- Song rows: number, cover, title over artist, album or number of plays, date added, length. Small marks for explicit and "has a video". The playing row has a green title and moving bars. A row under the pointer turns grey and shows "add".
- Search: one wide best result, then a shelf, then mixed rows with a small label for the kind.
- Suggestions: the typed part is bold, the rest grey. Text suggestions first, then artists and playlists with their own button.
- Large player: fills everything between the top bar and the player bar, coloured by the cover. Icons choose cover, video, artist or lyrics. Cards below: related videos, credits, artist, next in queue.
- Lyrics: very large, on a flat colour from the cover. Sung lines dimmed, the current one white, coming ones pale.
- Album page: the artwork colour fills the head and fades below it. Small word for the kind, a very large title, then artist, year, number of songs and length on one line. Rows have number, title over artist and length, without covers. The row under the pointer shows play in place of the number, then add and menu.
- Song menu: dark card in groups split by lines, keys on the right: playlist, liked songs, queue; radio, artist, credits; share.
- Library list: title, add and widen, filter pills by kind, a search button and a sort choice, then round or square pictures with name and kind.
- Browse: coloured cards with a tilted picture at the corner.
- Settings: one centred column, plain rows, green switches.

**What the account page of the web player offers** (corrects the research): a streaming quality field that shows "Automatic", volume levelling, compact library, and switches for music videos and Canvas. An equaliser is drawn, but Spotify says there to use its Mac app for it, so it probably does not work on the web. "Switch to video" is offered to this Free account.

**Left out on purpose:** adverts for Premium and the app, merchandise, comments, social links. Podcasts are not part of TAORUS so far.

**Ours, not Spotify's:** the name, icons, font and the exact green.

## Deezer: what the images show

Web player in Spanish, Premium account, **light theme**, about 1300 by 855 pixels.

**Structure**

- White page. Side bar and player bar in a very light violet grey, separated by thin grey lines, not by gaps.
- Side bar with text: Home, Explore, then groups for Library, Quick access and Playlists. The current entry gets a rounded grey field and its icon becomes solid violet. A button folds the bar.
- Top: only a wide rounded search field, notifications and account. No back and forward buttons.
- Player bar over the full width: cover, song and artist, like and add; controls and time in the middle; lyrics, queue, volume and sound settings on the right. No full screen button there.

**Rules that make it recognisable**

- One violet for playing, chosen and primary. The play button is violet, also in the player bar. The progress line is violet.
- Titles of albums and playlists are condensed, black and very heavy, in up to two lines. Everything else is a plain, slightly heavy sans.
- Covers have clearly rounded corners, about 16 pixels when large. Artists are round, with name and number of fans centred below.
- What plays is marked with a violet disc and a moving wave on the cover, and the whole row turns violet.
- Rows: cover, number and title, then lyrics, like and menu icons, then artist, album, length, popularity in five small strokes, and a box to select several.
- The microphone appears only on songs that have lyrics.
- Buttons with an outline ("See all") stand beside a section's title, arrows for its shelf at the right edge.
- Search: tabs with a violet line below the chosen one, a wide card for the best result with its top songs, then shelves by kind.
- Mixes: three columns of flat cards, cover on the left.
- Playlist: a field to search inside its songs.
- Queue: fills everything above the player bar. Large cover, song and actions on the left; the list with its length on the right, a cross on every row, and a switch for automatic recommendations.
- Lyrics: fills the same space in one flat colour from the cover. Cover on the left, very large centred lines on the right, coming lines fade. A button offers a translation.
- Small panels: large round corners, a soft shadow and a pointer to their button.

**What this account may do** (corrects the research): the sound panel offers Standard 128 kb/s, High 320 kb/s and HiFi up to 24-bit, 192 kHz, plus volume levelling and a queue shared between devices. The account menu has a theme and colour page, which no image shows.

**Left out on purpose:** profiles of other listeners, podcasts, music quizzes, live radio, account and notification forms.

**From the third block:**

- Artist: round picture, narrow title, fans, one wide button, then tabs. The overview has the top songs numbered on a large pale card, with playlists and similar artists in a slim column beside it. A second card shows one release. Below, each kind of record has its heading on a line across the page.
- Menus: one pale card with very round corners, no lines between groups.
- Library: small heading with a count, a create button at the right, filter pills with a violet edge, a sort choice and a search field.
- Folded side bar: pictures only, the playlists and the create button below them.
- Records: title, artist, date, and a small "explicit" label.

**Ours, not Deezer's:** the name, icons, both fonts and the exact violet.

## Apple Music: what the images show

Web player in English, dark, about 1200 by 780 points.

**Structure**

- Side bar with a slightly lighter tone and one thin line, no gaps: Search, Home, New, Radio, then groups for Library and Playlists. The current entry gets a rounded field and a heavier name.
- No bar at the top. Search has its own page, with a centred round field and a switch between the catalogue and the own library.
- The player bar is a floating glass capsule, centred on the page and not on the window. The page scrolls beneath it and its colours show through, blurred. Order: shuffle, back, play, next, repeat; cover, title and a running second line with a thin progress line below; menu, lyrics, queue, volume. With nothing playing, the middle holds only a mark.
- Queue and lyrics open as a column on the right. The page gets narrower and the capsule moves with it.

**Rules that make it recognisable**

- Neutral dark grey by default. Artist and album pages take one deep colour from the artwork, and it colours everything: page, side bar, capsule, menus and the second line of text.
- Large quiet titles, heavy but not condensed. Section titles carry a small arrow when there is more.
- Covers have small rounded corners and a hair-thin light edge. Artists are round. An artist without a photo gets a cover on a coloured disc, or a microphone.
- Main buttons are white: round on an artist page, a wide pill on an album page. Beside them stand small round glass buttons.
- Artist page: a very large photo that melts into the page colour, the name or the artist's own lettering, and three centred buttons. Then latest release beside top songs, essential albums, albums, singles, videos, playlists, live albums, appears on, shows, more videos, similar artists.
- Album page: cover on the left; title, artist, genre and year, short text with "more", then shuffle, play and add. Rows have only number, title, length and menu, with thin lines between them. A dot marks some songs; its meaning is not explained in the images.
- Album page, below the songs: other versions, videos and shows on a darker tone of the same colour.
- Playlist page: like the album page, with columns for song, artist, album and time, a cover on every row, the number of songs and total time at the end, then the artists in it. Songs that can't be played are dimmed and have no length.
- Favourites are a yellow star: beside titles, before rows, and as a filled yellow button. Something already in the library shows a tick instead of a plus.
- Home: tall cards with a picture to the edge and text at the bottom, then recently played, then shelves. A missing cover is a grey tile with a note.
- Radio: rounded white tiles for live stations, then episodes with date, title and one line.
- Library: a small centred title and a sort menu at the top right. Songs are a table with alternating row tones. Artists have a list on the left and the chosen artist on the right. Albums, playlists and recently added are plain grids. An empty place says what to do next.
- New: large wide cards with a small label, title and line above the picture, then shelves.
- Search: coloured category cards with a single-colour photo; results as six wide cards, then shelves by kind.
- Suggestions: a glass panel with text suggestions, then artist, songs and albums with their kind.
- Song lists on shelves run in three rows across several columns.
- A card under the pointer darkens and shows play and menu. A row shows add. The playing song has moving bars on its cover.
- Menus: a dark panel in the page colour, one line per action, icon on the right.
- Large player: fills the window with a soft, moving-looking colour field from the cover. Cover, title, time, controls and volume on the left; lyrics on the right.
- Lyrics: large and heavy. The current line is sharp and fills from left to right, part by part; the others are blurred and fade with distance. Different singers stand on different sides. Three dots mark a pause.

**To check when building:** whether the web player gives TAORUS the timing within a line and the side of each singer. If not, lines light up as a whole and all stand on one side. Nothing is invented.

**Left out on purpose:** profiles of other listeners, embed codes, "Open in Music", page footer.

**Ours, not Apple's:** the name, the mark in the capsule, icons, font and the exact accent colour.

## Unclear, to ask about

- Apple Music: the accent is light blue in the images, only "Clear" is red. It may follow a setting of the computer or browser. Check before choosing ours.

- Deezer: light, dark, or both? The images are light, and Deezer offers a choice.

- Should podcasts and audiobooks be part of Spotify Default? Five Spotify images and several Deezer images show podcasts. Until decided, they are left out.
