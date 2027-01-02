# Changelog

Versions are `MAJOR.MINOR.PATCH.BUILD`. The rules are in the [README](README.md#versions). Versions before 0.3.1.0 had three numbers.

## 0.26.1.0

**Why this number:** corrections only, from looking at 0.26.0.0 on a real graphics card.

- Material 3 with a twist: the handles in the player no longer have a dark frame, names keep clear of the slanted stripes and of the arrow on Home, and narrow letters no longer touch.

## 0.26.0.0

**Why this number:** a new interface. [What changed and why](docs/CHANGES_0.26.0.0.md).

- Material 3 with a twist, the sixth interface of our own: Google's colour roles, shapes and springs, pasted up like a poster.
- The player is a column at the right in the colours of the song. Its progress line is a wave that travels while there is music.
- Light, dark or the system's choice, eight accents and any other colour, and a frame that can follow the music.

## 0.25.1.0

**Why this number:** corrections only. [What changed and why](docs/CHANGES_0.25.1.0.md).

- The record no longer blinks when the full screen opens or closes, or when its bar comes and goes. In every interface.
- Neumorphism shows names with more than one word. They were missing in the built app.
- Neumorphism: the name of the song fills without visible steps, and the grown threads cover the whole artist page.

## 0.25.0.0

**Why this number:** a new interface. [What changed and why](docs/CHANGES_0.25.0.0.md).

- Neumorphism, the fifth interface of our own: one piece of porcelain under one lamp, with the light of each cover below it.
- Names are carved. In the large player and the full screen, the part of the song that has played stands up.
- The volume is a knob that turns.

## 0.24.1.0

**Why this number:** corrections only. [What changed and why](docs/CHANGES_0.24.1.0.md).

- Liquid Glass keeps its drops in the full screen, and on the way back.
- When a song repeats, the bar, the time and the words begin again with it.
- An artist whose picture or film does not load gets the picture of the active service, and never an empty space.

## 0.24.0.0

**Why this number:** a new interface, and progress bars that work differently. [What changed and why](docs/CHANGES_0.24.0.0.md).

- Liquid Glass, the fourth interface of our own.
- Every progress bar follows the pointer at once and shows the time you are about to choose. Escape cancels.
- After a jump the bar no longer springs back for a moment.
- Y2K Chrome and Experimental are complete and no longer called prototypes.
- All five music services are integrated and offered to everyone.

## 0.23.0.1

**Why this number:** a correction of one size.

- Experimental: in a wide window the name of the song in the large player was set flat, as it is meant for small windows only. It has its two lines again.

## 0.23.0.0

**Why this number:** a third visual profile of our own can be chosen. Nothing existing changes, so it is a feature and not a new generation.

- **Experimental (prototype)**, in Settings under Appearance. Every record gets its own sign, and the signs build the interface. [What was built and how it was checked](docs/CHANGES_0.23.0.0.md).
- Two new typefaces, Big Shoulders and Geist Mono, both with the SIL Open Font License. They are only loaded with this profile.
- For developers: `?many` in the browser preview fills the library with 500 entries.

## 0.22.0.1

2027-01-01. **Why this number:** build. What the released 0.22.0.0 showed on Linux.

- Editorial on Linux and macOS: the name of the song on the spine was broken. WebKit does not write downwards inside a button, so the line is now set level and turned as a whole.
- Editorial: facts and buttons on an artist's photograph stand on the colour of the page, so they can be read on any picture.

## 0.22.0.0

2027-01-01. **Why this number:** minor. The Editorial interface is designed again. [What changed and why](docs/CHANGES_0.22.0.0.md).

- The bar at the bottom is gone. The player is the spine of the issue: at the left, in the colour of the song, with its name along it, and it fills while the song plays.
- Home opens with three blocks of colour from its first three records. Artists open with a photograph, or their moving picture, and their name as large as the page.
- The large player is a spread of two pages, and the lyrics are a poster. Editorial has its own full screen.
- The library is a register with the cover of the line you point at. Sections take turns between three layouts.
- The other interfaces are unchanged.

## 0.21.0.3

2027-01-01. **Why this number:** build. Not published.

- Y2K Chrome: the metal is drawn in one piece again, as before 0.21.0.1. The strips saved only about 10 MB in the end and cost the graphics card 40% more on Home. It still drifts with 20 pictures a second instead of 24.

## 0.21.0.2

2027-01-01. **Why this number:** build. What the measuring of 0.21.0.1 showed. Not published.

- Windows: scripts keep less memory in reserve.
- The metal is drawn in two strips instead of four, strips without metal are left out, and it drifts with 20 pictures a second. Four strips had cost the graphics card half as much work again.

## 0.21.0.1

2027-01-01. **Why this number:** build. Less graphics memory in Y2K Chrome, and one thing of 0.21.0.0 taken back. Not published.

- The metal is drawn in four strips, one after the other in the same small place. It looks the same, and its smooth edges need a quarter of the memory.
- The clean-up on Windows is gone. Careful measuring showed that the web view does the same by itself 15 to 25 seconds later.

## 0.21.0.0

2027-01-01. **Why this number:** minor. TAORUS asks for much less memory, most of all on Linux. Not published. Explained with all numbers in [docs/REPORT_0.21.0.0.md](docs/REPORT_0.21.0.0.md).

- Linux: each page gives memory back while the program runs, covers are painted on the processor's cores instead of being kept by the graphics driver, and an empty service page closes before the next one opens.
- Every system: only one other service stays open, and only if a song is waiting in it.
- Y2K Chrome: the metal comes to a stand when music is paused, and then nothing at all is drawn. The ring leaves room for the buttons, and for the song list inside an open sleeve.
- On fast displays a turning record is drawn 40 times a second instead of 60. While you touch it, it is 60 again.

## 0.20.0.0

2027-01-01. **Why this number:** minor. Y2K Chrome has a full screen of its own. Not published. Explained in [docs/CHANGES_0.20.0.0.md](docs/CHANGES_0.20.0.0.md).

- Full screen in Y2K Chrome: the record, CD or cassette in its ring of liquid metal, the name in mixed letters, the colours of the record. The metal player melts away while nobody moves the mouse, and comes back.
- A ring of metal surrounds the disc itself, follows it and turns with it. Cassettes and closed covers stand in a frame. The arms are gone.
- Opening a record holds the page up for a shorter time: the graphics driver prepares it on other processor cores, and its pictures are sent one by one. This counts for every interface.

## 0.19.1.0

2026-12-31. **Why this number:** patch. Y2K Chrome looks the same and asks much less of the computer. Not published. Explained in [docs/CHANGES_0.19.1.0.md](docs/CHANGES_0.19.1.0.md).

## 0.19.0.1

2026-12-31. **Why this number:** build. Repairs to Y2K Chrome after its first run on a real computer. Not published.

- Large player: the title stands beside the record instead of behind the claws. The claws are smaller, and their buttons are free.
- The time line has a dark or light edge, so it can be seen on every page.
- Artist: what is read stands in shade, also over a bright film. The film now also plays while a song with a video plays.
- Home: covers fit better between the strands. The player no longer reaches the spine.
- Thorns end in one clean point, without crumbs.

## 0.19.0.0

2026-12-31. **Why this number:** minor. A second profile of our own, **Y2K Chrome**, as a prototype. Not published. Explained in [docs/CHANGES_0.19.0.0.md](docs/CHANGES_0.19.0.0.md).

- Choose it in Settings, General, Interface: "Y2K Chrome (prototype)". It works with every service.
- Liquid metal stands on every page: a spine with one thorn for each song, a web that holds records, blades around an artist, claws around the record that plays.
- The player has no bar. It is a piece of metal with the buttons in its rings, and time runs along its blade.

## 0.18.0.1

2026-12-31. **Why this number:** build. Two repairs to the one before. Not published.

- A video waits until the large player has risen. Before, it appeared about half a second too early.
- The title in the large player has stronger thin lines too.

## 0.18.0.0

2026-12-31. **Why this number:** minor. Editorial learns to move, and its titles are easier to read. Not published. Explained in [docs/CHANGES_0.18.0.0.md](docs/CHANGES_0.18.0.0.md).

- **Titles have one clear colour** and stronger thin lines.
- **Every change of page moves:** Home, Library, Search, artists and records, the large player, Lyrics, Queue, Credits, full screen, Settings, menus.
- The five Defaults are as they were.

## 0.17.1.2

2026-12-31. **Why this number:** build. Two small repairs below the songs of a record. Not published.

- The strip behind the places turns to paper when the coloured part of the page ends.
- A long name under a large cover no longer shows the top of a third line.

## 0.17.1.1

2026-12-31. **Why this number:** build. One repair to the one before. Not published.

- The scrollbar beside a record takes the record's colour. In 0.17.1.0 it was a light strip on dark pages, without a visible handle.

## 0.17.1.0

2026-12-31. **Why this number:** patch. It only repairs the Editorial prototype. Not published. Explained in [docs/CHANGES_0.17.1.0.md](docs/CHANGES_0.17.1.0.md).

- Menus can be read again, long descriptions stay in their column, and song names are no longer cut in half.
- The cover travels correctly on the way back and from search results.
- The wide headings appear as designed in the built app, and the last letters of a title are whole.

## 0.17.0.0

2026-12-31. **Why this number:** minor. It adds an interface and changes none. Not published. Explained in [docs/CHANGES_0.17.0.0.md](docs/CHANGES_0.17.0.0.md).

- **Editorial, as a prototype.** The page of an album, playlist or mix is designed: the title is the picture, and the colour comes from the cover. Every other page works and is still plain.
- Choose it in Settings under Interface. The five Defaults are as they were.

## 0.16.0.0

2026-12-31. **Why this number:** minor. Interfaces get their own folder, options and a safety net. Nothing is taken away and the five Defaults look the same. Explained in [docs/CHANGES_0.16.0.0.md](docs/CHANGES_0.16.0.0.md).

- **An interface that breaks no longer leaves an empty window.** TAORUS shows the service's Default, says so, and the music goes on.
- **One damaged setting no longer resets all of them.** Unknown ones are kept, and there is a copy of the last good file.
- **Opening the player with a record no longer leaves memory behind.**
- Only the interface you use is loaded.
- For development: options for each interface, the record without its buttons, shared page logic and controls, and `npm run test:profiles`.
- **Linux:** an AppImage and a script that installs it, see [docs/LINUX.md](docs/LINUX.md).
- **Going back:** a version up to 0.15 that saves settings removes the options of interfaces. All other settings stay.

## 0.15.0.0

2026-12-31. **Why this number:** minor. It adds functions and takes none away. What was changed, why, and how it was checked is explained in [docs/CHANGES_0.15.0.0.md](docs/CHANGES_0.15.0.0.md).

- **One album page for all five services**, with date, genre, length, label and copyright where the service gives them.
- **Virtual albums:** a long YouTube video with chapters, or with times in its description, is shown as an album. A song jumps to its place in the original video. Without times there is no invented list.
- **Photographs from the web for the photobook**, off until switched on, with your own Tavily and Gemini keys. At most ten, each with its source. Not tested with real keys yet.
- **English everywhere**, also for words that come from the services. The language of your accounts is not touched.
- New microphone icon.
- The song that plays leads to its album in every interface.

## 0.14.1.0

2026-12-30. **Why this number:** patch. It repairs what the owner found while using 0.14.0.0: empty photobooks and booklets, TIDAL's sound quality, a black area over the page, and moving covers that were missing. Details in [docs/CHANGES_0.14.1.0.md](docs/CHANGES_0.14.1.0.md).

- **Photographs were thrown away:** Wikimedia now sends them from another address, which TAORUS did not accept. Almost every photobook was empty because of it.
- Photographs are also found by who is shown on them. Fans in costume are left out. If there is none from the time of the release, the nearest years are shown, and the book says so.
- If MusicBrainz has no story or is busy, the album's own article is looked for by way of its artist, or a page tells about the artist. Wikipedia in English, Spanish, Portuguese and French.
- **TIDAL's sound quality can be changed.** TAORUS sent the choice in a form that TIDAL does not read.
- **Texts from research:** without a Tavily key and without a text in the open databases, TAORUS gave up without asking Gemini, and remembered that for 90 days. Now it says so and remembers nothing. A failure names the service that failed. A refused text gets a second try.
- **The video no longer covers the page** when you scroll in the large player.
- **Moving covers** from Apple Music, on the page of an album or playlist and in the large player of the Apple Music interface.
- A service you leave gives back memory at once.
- When nothing is found, TAORUS says what it asked and what it heard.
- The record turns with half as many pictures a second, and the small bars stand still, while another window is in use.

## 0.14.0.0

2026-12-31. **Why this number:** minor. Records gain ten finishes, and booklets and artist pages new parts. What was changed, why, and how it was checked is explained in [docs/CHANGES_0.14.0.0.md](docs/CHANGES_0.14.0.0.md).

**Records**

- **Ten finishes:** Solid Color, Translucent, Smoke, Marble, Splatter, Split, Pinwheel, Picture Disc, Glitter, Tri-Color. All are calculated from the album, none is made by AI.
- **Settings show them as ten cards** with a preview. Each can be switched off, or be used for every album.
- **Custom Color** is the new default: the cover's main colour, or one you pick. Settings that exist already are not changed.
- The same album gets the same record on every service.

**Poster, photobook, booklet**

- Three separate papers instead of one row of sheets. The poster is unchanged.
- The booklet tells the album first and then the song that plays. The next song changes only its own part.
- Better choice of passages from Wikipedia.
- Optional: texts written from web research, with your own keys for Gemini and Tavily, checked against their sources.

**Artist pages**

- Lettering, pictures, film and concerts appear one by one. Concerts say that they are being looked for, and can be tried again.
- Artist pictures and concerts also in TIDAL Default and YouTube Music Default, if switched on.
- Artists are found faster, by the same strict rules.

## 0.13.0.0

2026-12-30. **Why this number:** minor. Lyrics gain a new way to be shown and followed, besides many corrections. What was changed, why, and how it was checked is explained in [docs/optimization/CHANGES_0.13.0.0.md](docs/optimization/CHANGES_0.13.0.0.md).

**Memory and network**

- **At most two services stay open besides the one in use** (one on macOS and Linux). A third is closed after ten seconds, unless it plays. In one run on Windows, 998 MB instead of 1,337 were asked for a minute after using all five. The peak hardly changed.
- Covers of earlier albums are let go half a minute after the player is closed. An album still gets the same record when it comes back.
- Requests have five levels of priority. What is no longer needed is called off. A source that says "busy" gets a pause and a second try.
- Answers from the open databases are kept on disk for a week, so the same artist is not looked up again.

**Physical media**

- **The disc moves with its case.** Records, CDs and cassettes no longer cut through it when it turns.
- **Records in album colours** are no longer almost black, and specks appear only where they suit the colours.
- **The poster shows the whole cover, always in one layout.** No artist picture takes its place.
- CD rings without notches. Booklet pages and cassette labels are printed only when they change.

**TIDAL**

- Artists that showed "Nothing here" wait for the right answer, and an empty page is not remembered.
- Videos, concerts and photographs are also found by the shop's artist number and shared albums. No picture is shown for an artist that cannot be told for certain.

**Lyrics**

- The line that is sung stays in view. Scrolling by hand stops that, and **a round button takes you back**, in all five interfaces.
- **Apple Music Default lights each word up as it is sung**, when the service gives times for words. Otherwise the line itself is animated. TAORUS makes no times up.
- A song is found in the booklet even if its title is written differently there.

**Lists**

- **A click anywhere on a song plays it**, in every list and interface. Hearts, menus, links and grips keep their own purpose. A double click counts as one.

**Performance session**

- The report says when memory rose and fell and what went on then, how long each service was open, and what was kept at the end.

## 0.12.5.0

2026-12-30. **Why this number:** patch. The measuring session answers one more question.

- **The report says what each page holds:** how many pictures, films and canvases, and how much they take unpacked. Numbers only, never what they show. This is to find out why the graphics process needs about 300 MB more in the owner's own profile than in an empty one.
- The last kind of Apple Music pictures that still came too large is loaded at a fitting size.

## 0.12.4.0

2026-12-30. **Why this number:** patch. One more finding from the measurements.

- **Covers are loaded as large as your screen shows them.** Until now every cover came in one size, made for very sharp screens. At a scale of 125% that was about twice as many points as needed. On a very sharp screen nothing changes.

## 0.12.3.0

2026-12-30. **Why this number:** patch. The large player and TIDAL's start, after measuring 0.12.2.0 on Windows.

- **The blurred colours behind the player cost far less.** Each used to be a layer as large as the window that the graphics card blurred again and again. They are now drawn once into a tiny picture. The look is the same.
- **The page below an open player** is no longer kept on the graphics card. It is back at once, at the same place, when you close the player.
- **TIDAL's first page.** TIDAL first shows an automatic check that passes by itself after about four seconds. TAORUS asked for the page during that check, failed, and said that TIDAL needed you. It now waits for TIDAL itself, and only speaks up after eight seconds.
- **TIDAL's mix covers** load with 640 points instead of 1,500.
- The key "/" reaches the search field again when a large player was open.

## 0.12.2.0

2026-12-30. **Why this number:** patch. Faults found while measuring 0.12.1.0 on Windows.

- **A service you left is closed after five minutes,** or after 30 minutes if a song is paused in it. Only that really frees its memory, about 140 to 180 MB each on Windows. Sleeping only lets Windows move it to disk. Choosing the service opens it again, signed in as before, with its home page shown at once from the copy TAORUS keeps. A song that was paused for over half an hour in another service is no longer loaded then.
- **Waking no longer takes up to five seconds.** TAORUS waited for the page's next regular report. Now it asks for one.
- A first try at TIDAL's failing first page. It did not help, see 0.12.3.0.

## 0.12.1.0

2026-12-30. **Why this number:** patch. Small steps after the first measurements of 0.12.0.0 on Windows.

- Services you are not using fall asleep after half a minute instead of a full one.
- When nothing plays and nothing is asked for a minute, the page of the service in use gives back memory it can load again, on Windows. The next click ends that.
- The report also counts memory that Windows has only moved to disk, so that it does not look saved. It says which part of the network traffic it cannot see.

## 0.12.0.0

2026-12-30. **Why this number:** minor. A measuring session, services that rest and sleep, and solid records, CDs and cassettes. No feature was removed.

- **Apple Music Default shows artist pictures whichever service plays.** An artist is recognised by number, or by name together with their own albums, never by name alone. Where no wide photograph exists, a large portrait stands in. The choice is still off at first, and an artist page now offers to turn it on.
- **Hidden pages rest.** The official pages of Apple Music, Spotify and Deezer no longer draw while nobody sees them. On Windows, version 0.11.0.0 used a quarter of a processor core and a fifth of the graphics chip while nothing played. Measured with the screen locked, that is now close to nothing.
- **Services you are not using sleep** after a minute without music, on Windows. Choosing one wakes it.
- **Loading.** Playing and opening come before pictures and extras, the same question is asked once, and answers that come too late are dropped. Pages you have seen open at once and are renewed quietly. When something takes long, TAORUS says so and offers "Try again".
- **Measure a session** under Settings, About, Performance. Start it, use TAORUS, press "Stop and save", and a report with memory, processor, graphics and loading times is written on this computer. Titles, searches and accounts are not in it.
- **Records, CDs and cassettes are solid.** Rounded edges and real holes, a spine that folds with the sleeve, a CD case with clear walls and a titled spine, a cassette with rolls of tape inside, and a case it fits in.
- Texts about Deezer, Spotify and Apple Music no longer say that they wait for an account, because all five services were signed in to and used.

## 0.11.0.0

2026-12-30. **Why this number:** minor. Artist pages gain pictures and concerts. The structure stays the same.

- **Artist pictures and concerts** in Spotify Default, Deezer Default and Apple Music Default: a wide photograph, a silent moving picture, the name in the artist's own lettering, and coming concerts, each only where it exists. **Off until you switch it on** under Settings, Appearance, Artist pages. They come from the artist's public page on Apple Music, read without an account when you open an artist. Apple does not offer this to other programs and could stop it at any time.
- The right artist is found by number, through MusicBrainz or Wikidata, never by name alone. When there is any doubt, nothing is added.
- TIDAL Default and YouTube Music Default stay as they are.
- **Faster lyrics.** The open database LRCLIB is asked for the exact song first, which is about ten times less to load, and it no longer waits for a slow service. Lyrics that were found open again at once.
- **Enter in Spotify Default's search no longer saves the first proposal.** Since 0.8.0.0 it pressed the save button of that proposal while it searched. Without an account it only showed a message.
- **Large titles in Deezer Default** use their own narrow letters again. Built versions since 0.7.0.0 showed another typeface.

## 0.10.0.0

2026-12-30. **Why this number:** minor. Deezer's library, and colour themes. The structure stays the same.

- **Colour themes for every interface.** Clair, Noir, Cosmos, Violet, Sakura, and Custom, where you pick a background and an accent and see the result at once. They are under Settings, Appearance, with a small drawing of each. Every interface keeps its own theme. "Original" is what you had, and it is unchanged. TAORUS works out the other colours, so words stay readable with any pair, and says so when it has to change one.
- **Deezer's library is built:** favourite songs, albums and artists, own and followed playlists, saving, and creating, renaming, sorting and deleting playlists. A new playlist is private. This waits for a first run with an account.
- **Deezer: proposals while typing, playlists and search results beyond the first part, and credits for every song.** These work signed out.
- **Deezer's own timed lyrics for every song,** also signed out. Before, they came only for the song that played.
- **More Deezer songs start.** Deezer often plays another issue of a song under another number. TAORUS took that for the wrong song and showed an error. Among the first 100 songs of one playlist, this was the case for ten.
- Picking another song before the first one starts no longer shows "did not respond in time".

## 0.9.0.0

2026-12-30. **Why this number:** minor. A fifth service and a fifth interface. The structure stays the same.

- **Apple Music, still being tested.** Home, New, Radio, categories, search with proposals, albums, artists, playlists, credits, queue and music videos work on Apple's official page, signed out. Songs then play as samples of 90 seconds. Library, own playlists, favourites, stations, lyrics from Apple, sound quality and Autoplay are built, and wait for a first run with an account.
- **Apple Music Default.** From the owner's screenshots: a lighter column of places, a window that takes the colour of the album in front, a floating player, wide artist pictures, lyrics beside the page, a player in the colours of the cover, and a portrait layout. Records, CDs and cassettes work in it.
- Menus show the sign that a service uses for keeping something, such as a plus, instead of always a heart.
- An empty search is now a place to browse from, for interfaces that offer it.

## 0.8.0.0

2026-12-30. **Why this number:** minor. A fourth service and a fourth interface. The structure stays the same.

- **Spotify, still being tested.** Home, Browse, search with proposals, albums, artists and playlists work on Spotify's official page, signed out. Playing, queue, library, Liked Songs, own playlists and lyrics are built after the page's own functions, and wait for a first run with an account.
- **Spotify Default.** A dark interface from the owner's screenshots: library at the left, page in the middle, the song or the queue at the right, coloured heads, lyrics over the page, a large player, and a portrait layout. Records, CDs and cassettes work in it.
- **Services still being tested have a switch.** Settings, General. It replaces starting TAORUS with `TAORUS_TRY`.
- **Artist and album names open again in Deezer.** A click on one under a song did nothing.
- Why Deezer cannot be signed in through your own browser is written in [new providers](docs/NEW_PROVIDERS.md#signing-in-to-deezer-in-your-own-browser).

## 0.7.1.0

2026-12-29. **Why this number:** patch. One correction, found by the owner on macOS.

- **Signing in to Deezer with Google, Apple or Facebook.** Deezer opens these in a second window, and TAORUS did not let any page open one, on any system. Now these three sign-in pages may, while the official page is in sight. Everything else a page tries to open stays closed. The window closes by itself when Deezer goes on.
- On macOS, Deezer's page also learns the version of the Safari on that Mac, as YouTube Music's page already does.
- All three windows open in the Linux app. A complete sign-in is not tested on any system yet.

## 0.7.0.0

2026-12-29. **Why this number:** minor. A third interface. The structure stays the same.

- **Deezer Default.** A light interface for Deezer, from the owner's screenshots: foldable side bar, home, search with a best result, albums, playlists, artists with tabs, library, queue, credits, lyrics, sound panel, menus, settings, and a portrait layout. Records, CDs and cassettes work in it. Deezer itself is still for trying, with `TAORUS_TRY=deezer`.
- **Every top song of a Deezer artist plays.** Before, only the first one did, and nothing followed it.
- **Lyrics no longer follow along in a 30-second sample.** A sample starts somewhere inside the song, so the marked line was wrong. The words are still shown. This applies to every service.
- New typefaces: Inter and Archivo, both under the SIL Open Font License.
- Not in it: Deezer's library, saving, own playlists and search suggestions. Nothing with a Deezer account is tested.

## 0.6.0.0

2026-12-29. **Why this number:** minor. The first of three new services works inside TAORUS, for trying only. The structure stays the same.

- **Deezer, for trying.** Home, Explore, search, albums, artists, playlists, credits, playback, queue and mixes work with Deezer's official page, signed out, where Deezer plays 30-second samples. It is not in the list of services yet. `TAORUS_TRY=deezer` shows it, in a borrowed interface.
- Deezer's sound quality and lyrics are built and not tested, because both need an account. Its library, saving and own playlists are not built.
- The core now tells services it knows from services it offers.
- [Visual references](docs/VISUAL_REFERENCES.md) for Spotify and Deezer are sorted.
- Contains every correction of 0.5.1.0.

## 0.5.1.0

2026-12-29. **Why this number:** patch. Corrections from the first use on macOS, and lyrics that are on from the start.

- **TIDAL's quality menu can be seen again.** It opened, but the player bar cut it off, on every system. It now also closes with Escape.
- **YouTube Music opens on macOS.** Its server sends a "not optimized for your browser" page to a web view that does not name its Safari version, which macOS leaves out. TAORUS now adds the version of the Safari on that Mac. Signing in with it is not tested yet.
- **Lyrics from LRCLIB are on from the start.** Who switched them off keeps them off. When nobody has timed lyrics, LRCLIB's words without times are the last resort, and no times are invented.
- New documents: [lyrics](docs/LYRICS.md) and [visual references](docs/VISUAL_REFERENCES.md). The package holds a separate test for Spotify, Apple Music and Deezer in `spikes/new-services`.
- **Hidden players stay awake on macOS,** which may otherwise put a page that nobody sees to sleep.
- The check in Settings changes the audio quality, plays the next song with it and puts your choice back.

## 0.5.0.0

2026-12-29. **Why this number:** minor. Booklets tell the story of the music, from new sources. The structure of the app stays the same.

- **TIDAL shows records, CDs and cassettes.** TIDAL's image host does not let a page draw with its covers, so TAORUS now loads them itself. If a cover does not load, the sleeve carries the name instead of the whole object going flat.
- **Everything turns around.** The sleeve or case and what lies in it turn separately, with buttons, by dragging with mouse or finger, and with the arrow keys. New backs: side B of a record, the read side of a CD, the back of a cassette case. The cassette's button works in every position.
- **A record turns itself over** when the music reaches side B, as the cassette already did.
- **3D comes back** after the graphics driver restarts. Before, it stayed off until the player was opened again.
- **Stories in booklets and sleeves,** if you agree: where, when and by whom the music was made, from MusicBrainz, and paragraphs from Wikipedia that name their sources. Every page prints its source and has a button that opens it.
- **Photographs match the release.** Only those taken within two years of it, without near copies. Optional scans of the release's own booklet from the Cover Art Archive, off until you switch them on.
- **The song is found in its album** even when YouTube Music gives it another number elsewhere. Before, its marks, lyrics page and needle were missing then.
- Long titles no longer run into the picture on one of the posters.

## 0.4.0.0

2026-12-29. **Why this number:** minor. Physical media is a new system, and settings are new. The structure of the app stays the same.

- **Records, CDs and cassettes** in the large player and in full screen, for both services. They open, come out, turn while the music plays and go back. Every action has a button.
- **Inside them:** track list, lyrics, credits and the service's text. Songs in a sleeve can be clicked to play.
- **A poster** in every record: one designed by TAORUS, the service's picture of the artist, and, if you agree, freely licensed photographs from Wikimedia Commons.
- **Settings** have sections, in the style of each interface. TAORUS can change the services' own switches, such as autoplay and pausing history.
- **Full screen** now also works for songs, with the button or F.
- **After an advert** on YouTube Music, a song could stay paused at its first second. TAORUS now starts it again. Tested with a stand-in player only, because no advert came after the last correction.
- The check in Settings also tests what records need.

## 0.3.1.0

2026-12-28. **Why this number:** patch. It fixes missing covers and videos that could not be played. The interfaces and the structure of the app stay as they were.

- **Playlist covers.** A TIDAL playlist without its own picture shows the album covers of its first four tracks, everywhere the playlist appears. The covers are remembered on your computer. Playlists with fewer tracks or missing covers use what there is.
- **Music videos.** Videos are now their own kind of media, with wide thumbnails. They play inside TAORUS, in the official player's own picture, with play, seek, volume, quality, loading and error states, and full screen.
- **YouTube Music** offers Song and Video for the same track when the service offers that switch to your account.
- **TIDAL** has Videos in the library and shows video thumbnails.
- **Search suggestions** on YouTube Music were empty in some answers. Fixed.
- **Versions** come from one file, and a check fails when any file disagrees.

## 0.3.0

2026-12-28. **Why this number:** minor. New search in both interfaces and a rewritten TIDAL browser.

- Live search suggestions, past searches and quick results, by keyboard and mouse.
- TIDAL Explore, search, "Show all" and the library rewritten from the 0.2.0 check report.
- YouTube Music repeat fixed.
- The app says when TIDAL sends 30-second previews.
- Layout fixes from the owner's screenshots.

## 0.2.0

2026-12-28. **Why this number:** minor. Most features of both services.

- Library, playlist editing, queue editing, Explore, radio, lyrics, credits and quality.
- Timed lyrics from LRCLIB, off until you agree.
- "Check that [service] works" in Settings.

## 0.1.0

2026-12-27. **Why this number:** the first build that ran.

- YouTube Music and TIDAL played by their official pages in a hidden window.
- The YouTube Music Default and TIDAL Default interfaces, and the animated change between them.
