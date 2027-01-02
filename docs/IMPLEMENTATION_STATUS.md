# Implementation status

Version 0.26.1.0, updated 2027-01-01. This is the record of what exists and what has been seen working. Anything not listed as working is not claimed.

## Where each service stands

| Service | Interface | Reading | Playing | Library | Stage |
|---|---|---|---|---|---|
| YouTube Music | Built | Works | Works | Works | **Integrated** |
| TIDAL | Built | Works | Works | Works | **Integrated** |
| Deezer | Built | Works | Works | Works | **Integrated** |
| Spotify | Built | Works | Works | Works | **Integrated** |
| Apple Music | Built | Works | Works | Works | **Integrated** |

The owner marked all five as integrated on 2027-01-01, and tests the whole application personally from here on. What a service does not offer is in [PROVIDER_CAPABILITIES.md](PROVIDER_CAPABILITIES.md).

On 2026-12-30 the owner signed in to all five services and found their main functions working. Which details were tried was not listed, so the older sections below keep what was known when they were written.

## Visual profiles

The five Defaults, Editorial, Y2K Chrome and Experimental are **complete** and stay available, as decided by the owner on 2027-01-01. Liquid Glass and Neumorphism are complete since 2027-01-02. Material 3 with a twist is built in a first complete version (0.26.0.0) and waits for the owner's review. [What was checked](CHANGES_0.26.0.0.md).

## 0.23, Experimental

| What | State |
|---|---|
| Signs, colours, player plate, album, library wall, full screen | Looked at with made-up music, in Chrome and partly in WebKitGTK |
| Home, artist, search, lyrics | First versions, looked at with made-up music |
| With a real account, on Windows or on a Linux computer | Not seen yet |
| Signs on packaging, more options | Not started |

[What was built](CHANGES_0.23.0.0.md).

## 0.21, less memory

All numbers, before and after, are in [REPORT_0.21.0.0.md](REPORT_0.21.0.0.md). Linux in a container without a graphics card, Windows on one laptop, both signed out.

## 0.20, a ring and a full screen for Y2K Chrome

| What | State |
|---|---|
| Ring around vinyl and CD, frame around cassettes and closed covers | Looked at with made-up music |
| Full screen of its own, also in a tall window, player melts away when quiet | Looked at with made-up music |
| Full screen with a real music video | Not seen yet, only with a stand-in |
| Graphics programs made beside the page, pictures sent one by one | Works in the test browser. Windows numbers: not measured yet |

## 0.19, Y2K Chrome as a prototype

| What | State |
|---|---|
| Album, artist, home, library, search, large player | Looked at in a browser with made-up music and one public-domain photograph, in windows from 620 to 1920 wide |
| Without 3D, and with reduced motion | Looked at. Pages are complete, the metal is missing or stands still |
| Very quick page changes (90, one every 35 ms) | One page left, the right one, music position went on. In the browser with 3D switched off. With 3D only 15 in a row, because this computer draws without a graphics card |
| Leaving the profile | Its 3D picture is released each time |
| Readable colours | 200 made-up covers: titles at least 6.9 to 1, small facts 4.5 to 1 |
| Windows, YouTube Music, signed out, real covers, 0.19.0.0 | 1920 x 1052 at 120 pictures a second. Standing and scrolling a list of 100: median 8.3 ms, longest 11.9 ms. Page changes: longest 20 to 43 ms. Opening the player with a 3D record: 112 ms. 30 changes in a row: longest 54.5 ms. The music position never jumped |
| Load on the same computer, standing still without music | Home: 8.7% of one processor core and 4.7% of the graphics card (Editorial: 0.6% and 0). Artist with film: 17.8% and 17.7%. Large player with record and music: 60% and 25% |
| Memory | 739 MB on Home, 1867 MB after the whole run. Whether it keeps growing was **not checked** |
| Ten visual faults found there | Repaired in 0.19.0.1, looked at with made-up music only |
| Signed-in libraries, other services, film together with music | **Not tested** |
| Linux app | **Not tested** |
| Holographic glass, own packaging prints, own full screen and settings | Not built |

## 0.22, Editorial designed again

| What | State |
|---|---|
| Home, record, artist, library, search, large player, lyrics, full screen | Looked at in a browser with made-up music, in four window sizes |
| Spine: seeking with mouse and keys, leaving and returning in full screen | Tested in a browser |
| Real services, signed-in accounts, Linux app | See [changes](CHANGES_0.22.0.0.md). **Not tested** with accounts |
| Settings in Editorial's own look | Not built, the shared ones are used |

## 0.17 and 0.18, Editorial as a prototype

| What | State |
|---|---|
| Page of an album, playlist or mix | Looked at in a browser, with made-up music and real covers, in seven window sizes |
| Other pages of Editorial | Work with made-up music. Plain on purpose |
| Windows, real services, signed out, 0.17.0.0 | 13 pages of YouTube Music, TIDAL and Deezer. Colours, playing, menus, back and 14 changes of interface without a pause (an advert played during part of it). It showed ten faults |
| Those faults, repaired in 0.17.1.0 | [List](CHANGES_0.17.1.0.md). All ten seen on Windows with real music. The scrollbar was then wrong on dark pages, repaired in 0.17.1.1 |
| Movement between pages, player, full screen, settings, 0.18.0.0 | Windows, YouTube Music, signed out: one page left after every change, right colours, scroll place kept, music without a jump. Longest frames: 46 ms between pages, 73 ms opening the player, 101 and 136 ms into and out of full screen with the 3D record. In 4 of 24 changes the picture stood still for 350 to 490 ms, cause unknown, also seen once in the YouTube Music Default |
| Spotify and Apple Music in Editorial, signed-in pages, Linux app | **Not tested** |

## 0.16.0.0, the ground under the interfaces

| What | State |
|---|---|
| Memory of the record is given back | Tested: the number of elements stays the same through 35 changes |
| An interface that breaks | Tested automatically, while loading and while drawing |
| Settings that forgive, and their copy | Tested automatically with old, wrong and damaged files |
| One folder for each interface, loaded when chosen | Tested with sample data. Pictures of the five Defaults compared |
| Options of an interface | Storage tested. **No window for them and no interface that uses them yet** |
| Record in three parts, page logic, controls | Tested automatically and by hand with sample data |
| Windows | 23 changes with real YouTube Music without a pause. Memory, damaged settings, start and pictures checked, [numbers](CHANGES_0.16.0.0.md#what-was-tested-and-what-was-not). Not tested: the other services, signed in, portrait |
| Linux app | AppImage opened and played YouTube Music on Fedora 45 and Ubuntu 24.04, signed out, in a container. [Details](LINUX.md) |
| macOS app | **Not run** with this version |

## 0.15.0.0, albums, virtual albums, web photographs, English

| What | State |
|---|---|
| Album page from facts, five services | Tested automatically for each. Seen on Windows in the Apple Music look with a real album of each service, signed out |
| Virtual albums from YouTube videos | Parts read from real videos, signed out: 22 and 16, and none where there are none. Page and player seen in five looks with sample data |
| Jumping to a part | Seen on Windows with the real YouTube. Not tested when an advert interrupts |
| Photographs from the web | Tested and seen with invented answers. **Not tested with real keys** |
| Microphone icon | Seen in two looks, three sizes, four states, and on Windows at 125 % |
| English from all five services | Seen signed out. Library texts of an account not seen |
| Song mode without a black area | Tested automatically. Not seen with a real account |
| Linux and macOS app | **Not run** with this version |

## 0.14.0.0, vinyl finishes, booklet, artist pages

| What | State |
|---|---|
| Ten vinyl finishes | Seen from the front, the back, at an angle, turning and half out of the sleeve, on seven invented covers and with a picked colour. In Chrome with a software renderer, and all ten in the real app on Windows with a real graphics card, signed out on Deezer. Translucent is still subtle on dark records |
| Settings for them | Seen in four interfaces. Only one finish on, and all off, tested automatically |
| Vinyl, CD, cassette: opening, turning, returning, papers | 30 checks in each of five interfaces, all pass, with invented music |
| Album and song apart in the booklet | Seen in five interfaces. A song change keeps the album's pages and asks only for the song |
| Research with Tavily and Gemini | Automated tests only. **Not tested with real keys** |
| Photographs and stories without MusicBrainz (0.14.1.0) | One real album in the Linux app: two photographs of the artist, release date and label, and later the story page. By program against the real databases: photographs for two artists, none for one that has none, an album story and an artist page. A busy MusicBrainz with invented answers in the browser |
| Official photoshoots in the photobook | **Not implemented**, no legitimate source found |
| Artist pages in parts | Seen in five interfaces, with slow, refused and good answers. **Not tested signed in** |
| macOS | Type check only |

Details: [VINYL_MATERIALS.md](VINYL_MATERIALS.md), [BOOKLET_AND_RESEARCH.md](BOOKLET_AND_RESEARCH.md), [ARTIST_PAGES.md](ARTIST_PAGES.md).

## 0.12.0.0 to 0.12.5.0, resting pages, measuring, solid objects

| What | State |
|---|---|
| Artist pictures in Apple Music Default with another service playing | Real artists found from TIDAL and YouTube Music numbers and from albums alone, among them Travis Scott, Nirvana and Tyla. Automated checks pass. Not yet seen with a signed-in TIDAL |
| Resting pages | Reading, playing, queue and search checked on the real pages of Apple Music, Spotify and Deezer, signed out. On Windows the idle load fell from 24.5% of a core to 0.4%, measured with the screen locked |
| Sleeping services | Seen on Windows, signed out: four services fell asleep, two were woken and played again. Sleep moves memory to disk and does not free it |
| Closing services left alone | Seen in the Linux app with the real Deezer page, signed out: closed, memory given back, opened again. Windows: four of five closed after about five minutes, and two opened again in under a second. The longer wait with a paused song is only tested in code |
| Requests, "Try again" | Automated tests, and checks with answers that never come |
| Measuring a session | Wrote its report on Linux and on Windows. The loaded bytes are incomplete, because parts that load in a frame or worker are not told |
| Solid records, CDs and cassettes | Looked at from many angles in Chrome, and all object checks pass |
| macOS | **Not run.** Services do not sleep there, they are only closed, and memory is not measured there |
| Coloured records | Replaced in 0.14.0.0 |

## 0.11.0.0, artist pictures and concerts

| What | State |
|---|---|
| Photograph, moving picture, lettering, concerts in Deezer Default | Works with real data in the Linux app |
| The same in Spotify Default | Photograph, lettering and concerts seen with real data in the Linux app |
| The same in Apple Music Default | Seen in Chrome with a real page and sample music |
| Finding the right artist | 10 real Deezer artists tried by number, among them Björk, Nirvana, Tyla and Hikaru Utada. All ten led to the right page |
| What exists | Photographs for most well-known artists, lettering for about half, moving pictures for few |
| Windows | Built and opens on 2026-12-30. All 160 interface and 59 core tests pass there. Services and artist pictures not yet looked at |
| macOS | **Not run** |
| Apple's permission | **None.** Its terms do not allow programs to read its pages. Off until switched on, and it can stop working |
| Faster lyrics | Measured against LRCLIB, and tested with stand-ins for slow services |
| Records, CDs and cassettes | 30 checks each with Spotify, Apple Music and Deezer Default, 64 with TIDAL and YouTube Music Default, in Chrome with sample music. All pass |
| Deezer artist and song mixes | One run in five did not start with the chosen song as expected. Not explained yet. The other four did |

### Per service, 2026-12-30

| Service | Seen working | Not tested |
|---|---|---|
| Spotify | Search, pages, proposals, without an account | Sign-in, playback and library. What a Free account may do is unknown until then |
| Apple Music | Search, pages, short samples | Sign-in, whole songs, library |
| Deezer | Search, pages, samples, queue, lyrics, credits. Library and playlists against a pretend account | Sign-in in the new window, whole songs, a real library |

## 0.10.0.0, Deezer's library and colour themes

| What | State |
|---|---|
| Deezer: proposals, search in four kinds and beyond the first part, playlists of any length, timed lyrics, credits | Works on the real page, signed out, 38 checks with playing |
| Deezer: songs that play under another number | Corrected, seen on the real page |
| Deezer: favourites, saving, own and followed playlists, creating, renaming, sorting, adding, removing, deleting | Tested against a stand-in. Deezer's server accepted the form of every question and answered that nobody is signed in. With a real account **not tested** |
| Colour themes in five interfaces | Seen in Chrome with sample data. More than 3,500 words measured on home, proposals, menus, settings and player: none below a contrast of 4.45 in the five themes |
| Words over pictures and over a cover's colour | Looked at, not measured |
| The original colours | Compared part by part with 0.9.0.0 in 30 views: the same |
| Custom colours | 144 pairs in an automated test stay readable |

## 0.9.0.0, Apple Music

| What | State |
|---|---|
| Home, New, Radio, categories, search with six filters, proposals, artists, whole discography, albums, playlists, credits | Works on the real page, signed out, in Chrome. Home, Radio, categories, search and an artist also seen in the Linux app |
| Play, pause, next, previous, jump, seek, volume, shuffle, repeat, music videos | Works on the real page, signed out, with samples. Play, seek and the end of a sample also seen in the Linux app. That computer has no sound device, so nobody has heard it |
| Queue: add next, add last, move, remove, clear | Works on the real page, signed out |
| Lists longer than 100 songs | Tested against a stand-in. No long enough playlist was found signed out |
| Library, saving, favourite artists, own playlists, stations, Apple's lyrics, 64 or 256 kbps, Autoplay | Tested against a stand-in for MusicKit. With a real account **not tested** |
| Whole songs on Windows and macOS | **Not tested** |
| Whole songs on Linux | Expected not to work: the web view has no copy protection |
| Lossless and Dolby Atmos | Apple keeps them for its own apps |
| Favourite songs, sharing, "Suggest Less", profiles, radio episodes, Replay | **Not built** |
| Apple's sign-in page | Opens inside the page, seen in Chrome. Completing it is **not tested** |
| Apple Music Default | Seen in Chrome with sample data beside the owner's screenshots, 50 checks. Seen with real data in the Linux app |
| Windows and macOS | The code passes both compilers' checks. Not run |

## 0.8.0.0, Spotify

| What | State |
|---|---|
| Home, whole rows, Browse, genres, search with four filters, proposals, artists, albums, playlists beyond the first 25 rows | Works on the real page, signed out, 21 checks in Chrome. Home, search, proposals and an artist also seen in the Linux app |
| Starting a second time | Corrected before release. The page keeps its Home and does not ask again, so TAORUS reads what it kept |
| Spotify's sign-in page | Opens in the Linux app. Completing it is **not tested** |
| Play, pause, next, jump, seek, volume, shuffle, repeat, queue, likes, library, own playlists, lyrics | Tested against a stand-in for Spotify's page. On the real one **not tested**: signed out, Spotify plays nothing |
| Playing on Linux | Expected not to work: Spotify needs Widevine, which Linux's web view does not have |
| Playing on Windows and macOS | **Not tested** |
| Credits, song radio, sound quality setting, video | **Not built**, and marked unavailable |
| Spotify Default | Seen in Chrome with sample data beside the owner's screenshots, 36 checks. Seen with real data in the Linux app |
| Windows and macOS | The code passes both compilers' checks. Not run |

## 0.7.1.0, signing in to Deezer

| What | State |
|---|---|
| Google, Apple and Facebook open their window from Deezer's sign-in page | Seen in the Linux app. On macOS and Windows the code compiles, not tried |
| Completing a sign-in | **Not tested** |
| Signing in with email or phone | Was never blocked by TAORUS. **Not tested** |

## 0.7.0.0, Deezer Default

| What | State |
|---|---|
| Home, album, artist, playlist, search, suggestions, library, queue, credits, lyrics, sound panel, menus, settings, folded side bar, portrait | Seen in Chrome with sample data, beside the owner's screenshots |
| The same with Deezer's real page | Home, search, an artist, playing, queue, lyrics and a record seen in the Linux app, signed out |
| Records, CDs and cassettes in this interface | Seen in Chrome with sample data |
| TIDAL Default and YouTube Music Default after the shared parts changed | Earlier tests repeated and passed, see the table of tests |
| Playing from an artist's top songs | Corrected. Before, only the first song could be played. Now all 100 queue, tested on the real page |
| Suggestions while typing | Built in 0.10.0.0 |
| With an account, on macOS and on Windows | **Not tested** |

## 0.6.0.0, Deezer for trying

| What | State |
|---|---|
| Home, Explore, genre pages, search with filters, albums, artists, whole discography, playlists, credits | Works on the real page, signed out, in Chromium. Home and a playlist also seen in the Linux app |
| Play, pause, next, previous, jump, seek, volume, shuffle, repeat | Works on the real page, signed out, with 30-second samples. Play and next also seen in the Linux app. That computer has no sound device, so nobody has heard it |
| Queue: add next, add last, move, remove, clear, mix from a song | Works on the real page, signed out |
| Whole songs, sound quality, lyrics, adverts, anything with an account | **Not tested** |
| Library, saving, own playlists | **Not built** |
| macOS and Windows | **Not tested** |
| Offered in the list of services | Since 0.8.0.0 with the switch in Settings, General |

## 0.5.1.0, corrections from macOS

| Found on macOS | Cause | State |
|---|---|---|
| TIDAL's quality menu does not appear | The menu opened inside the player bar, which cuts off what leaves it. Not a macOS matter | Corrected, tested in Chrome. The choice itself is not yet confirmed with a TIDAL account |
| YouTube Music says the browser is not optimized | Its server refuses a web view that does not name a Safari version. Reproduced with that name alone | Corrected, the server now sends the player. Signing in on macOS is not tested |

0.5.0.0 was built on an M1 Mac with macOS 26.7. Its 135 tests passed there and it opened.

## In one paragraph

**0.5.0.0 makes every object turn around, brings them to TIDAL, and adds stories with sources to the booklets.** The owner used records, CDs and cassettes of 0.4.0.0 on Windows with real YouTube Music. On TIDAL they stayed flat, because its image host does not let pages draw with covers. The new way to load them was tested against the real host on Linux, but not yet in TAORUS with a TIDAL account.

## Physical media: where each part stands

**Seen working with real YouTube Music (Linux, signed out)**

- Real covers, track lists, years, album texts, credits and artist pictures on sleeves, cases and discs.
- Vinyl and CD chosen by the year. Coming out when the music starts, opening, turning over, the poster.
- A new album replacing the old one while the music goes on.
- Another song of the same album: the disc stays out.
- Full screen for a song.
- Music and animation together: in two runs of 10 seconds with constant clicking, the song moved on by the same 10 to 11 seconds.

- 0.5.0.0: a CD case and its disc turned separately. The booklet with a real "How it was made" page from MusicBrainz. Scans of the release from the Cover Art Archive as posters.

**Tested with stand-in music in Chrome, both interfaces**

- 0.5.0.0: turning cover and content of all three objects by button, drag and arrow keys, open and closed. Turning takes a thing out if it was in, and never sends anything to the player. A record turns itself over for side B.
- 0.5.0.0: the graphics context was destroyed on purpose. The object came back by itself. After five losses in a row TAORUS shows the cover and a "Try again" button, which works.
- 0.5.0.0: story pages, their sources, and the question before anything is asked.

- Case, booklet, page turning, "This song", marked lyrics. Cassette with side B and its insert.
- Interrupting: seven fast page turns, and put back, take out and open within a fraction of a second.
- Ten fast skips end on the right album, and skipped albums are not loaded.
- A record put back stays in until another album comes.
- A song clicked in the printed list plays. The animations send nothing to the player.
- Songs without album, without cover, with an album that does not open, 90-minute mixes, very long titles, Japanese text.
- A cover that does not load: the sleeve carries the name, and a line says so.
- Fixed designs are the same after a restart, and hold no pictures or addresses.
- Reduce motion, and losing the graphics card: no error in either case.
- Portrait and small windows.

**Tested only with invented answers**

- Paragraphs from Wikipedia, and photographs from Wikimedia Commons. Both refused our cloud computer as too busy (error 429), so neither has been seen in TAORUS with real content. The matching by year and likeness, the search, the limits, the choice, the credits and loading one at a time were tested with stand-in answers.

**Not tested**

- A song that stays paused after an advert. Seen twice on Linux, corrected twice. The last correction passed with a stand-in player, but no real advert came to confirm it.
- Everything physical in TAORUS with a real TIDAL account. Its host did send a cover to the new code.
- On Windows and macOS. Speed on a real graphics card.
- Crossfade. It exists only on TIDAL's page. TAORUS's animations do not touch the player, so we expect no effect, but nobody has seen it.

**Memory**

| Where | What | Result |
|---|---|---|
| Chrome, 0.5.0.0 | 48 album changes in all three formats | 15 shapes and 6 textures from the 12th change on. The interface's own memory 18.7, then 21.0 to 21.5 MB. No leak found |
| Linux, 0.5.0.0, one service loaded, software graphics | Home, playing, large player, poster | 616, 724, 898, 931 MB in all processes together. The 3D view adds about 185 MB, a good part of it because this computer draws without a graphics card |
| Windows, 0.4.0.0, 44 seconds after opening | All processes | **1.4 to 1.8 GB.** The graphics process alone varied from 629 to 975 MB. The cause is not known. The 3D code was not loaded then |

## Covers and videos: where each part stands

**Fully implemented and seen working on the real service (Linux, signed out, YouTube Music)**

- Video thumbnails, titles and artists in search and on pages.
- Playing a video inside TAORUS: picture, sound, play and pause, seek, next and previous, measured quality, loading state.
- Full screen by button, double-click or F, and back with Escape. Controls hide when the mouse rests.
- Going back to browsing while the video's sound continues, and reopening the picture at the same moment.
- Video to song and song to video. A song shows its cover again.
- Menus and the search list appear over the video. The picture steps aside while they are open.
- Adverts play in the same place with the service's own buttons. TAORUS does not skip or hide them.

**Implemented, tested only on an imitation of TIDAL's page or with sample data**

- TIDAL playlists: own picture first, otherwise the covers of the first four tracks. Checked with 0 to 4 tracks, missing covers, repeated covers and a cover that does not load.
- TIDAL videos: thumbnails, listing, their own type, playing with the right queue, Videos in the library.
- The picture of a TIDAL video. It uses the same mechanism as YouTube Music, but nobody has seen it with TIDAL.

**Partial**

- Switching between Song and Video on YouTube Music. TAORUS shows the switch only when the official player offers it. It was switched off while signed out, and we believe it needs Premium. It has never been used with a real account here.
- The cover of a TIDAL playlist is looked up when it is first seen, one playlist at a time, so a long list fills in gradually. It waits while you browse or start something.

**Limits set by the services**

- TIDAL plays 30-second samples without an active subscription, for songs and probably for videos.
- The service picks the video's resolution. TAORUS reports it and cannot raise it.
- TIDAL videos have no lyrics.

**Needs a different integration**

- A video inside a 3D object, with effects, or shared between two places at once. The picture belongs to the official player, and TAORUS places it without reading it.
- TIDAL on Linux may need a DRM helper. WebKitGTK in our container offers none.

**Cannot be done, or we will not do it**

- Downloading videos, removing adverts, or getting around copy protection.

## Everything else: what has been seen

**PC** means the owner's Windows PC, signed in, with 0.2.0. **Live** means the real service in the real app on Linux, signed out. **Stand-in** means automated tests against an imitation of the page. **Built** means written and type-checked only.

| Feature | YouTube Music | TIDAL |
|---|---|---|
| Play, pause, next, previous, volume | PC | PC in 0.1.0. The 0.2.0 check skipped it because search failed |
| Shuffle | PC | Stand-in |
| Repeat | Failed on PC. Fixed, and confirmed on the live site | Stand-in |
| Seek past the first minute | PC, to 1:10 | Built |
| Measured audio quality | PC, AAC 258 kbps | PC, 16-bit 44.1 kHz |
| Choosing audio quality | PC, Premium only | Read on PC, changing it not tested |
| Queue: view, jump, play next, add, move, remove, clear upcoming | PC | Read on PC, 100 songs. Changes stand-in |
| Home | PC | PC |
| Explore, "Show all" | PC | Timed out on PC. Rewritten, stand-in |
| Search results | PC | Timed out on PC. Rewritten, stand-in |
| Music videos | Live, 460p to 480p | Stand-in |
| Song and Video switch | Built, not offered while signed out | Not a TIDAL feature |
| Playlist covers from tracks | Not needed, the service sends them | Stand-in |
| Library: videos | Not a separate list | Stand-in |
| Search suggestions while typing | Live, about 0.1 seconds. Empty answers fixed in 0.3.1.0 | Stand-in |
| Past searches | Built, needs a signed-in account | Stand-in |
| Library: playlists | PC | PC, 32 playlists |
| Library: songs, albums, artists | PC | Came back empty on PC. Rewritten, stand-in |
| Save and remove songs | PC | Stand-in. The account option was not ticked |
| Playlists: create, rename, delete, add, remove, reorder | PC | Stand-in, same reason |
| Lyrics, credits | PC or live, for songs that have them | Built |
| Timed lyrics from LRCLIB | Live | Built, when TIDAL has none |

### What the reports from the PC showed

| Failure in 0.2.0 | Cause | Change in 0.3.0 |
|---|---|---|
| YouTube Music, repeat | The button we pressed did not always reach the wanted mode | Repeat is set in the player's own queue |
| TIDAL, Explore, search, "Show all" timed out | The page had the answer, but TAORUS did not recognise it | TAORUS recognises more kinds of answer, and reads the page's own lists as a second route |
| TIDAL, saved songs, albums and artists empty | TAORUS read the lists before TIDAL had filled them | It waits for them to fill, and reports an error rather than showing an empty library |
| TIDAL, shown as signed out | It looked for a value the page no longer uses | It uses the account the page has loaded |

### TIDAL may be giving 30-second previews

The owner's TIDAL screenshots show a "Preview" button and a length of 0:30 while signed in. TIDAL does this when an account has no active subscription, but we have not confirmed that is the reason. TAORUS now shows "Preview" when TIDAL sends a sample, and cannot turn it into a full track.

## Differences between the services

- **Timed lyrics.** YouTube Music's website gives plain text. TAORUS can look for timed lyrics on LRCLIB, a free open database. It is on unless you switch it off, and LRCLIB learns the title and artist of songs whose lyrics you open. If only words without times exist, they are shown without times. A match must have the same title, artist and length within 3 seconds.
- **Search suggestions.** YouTube Music answers a direct request. TIDAL's come from typing into the official page's own search box, so they arrive a little later. If none come, TAORUS shows quick search results instead.
- **Quality.** TIDAL offers its own levels. YouTube Music offers a choice only to Premium members, and has no lossless audio.
- **Credits.** TIDAL lists them for most albums. YouTube Music lists few, and says so when there are none.
- **Clearing the queue.** TAORUS removes the songs after the current one. YouTube Music's own "clear" stops the music.
- **Playlists.** Only playlists you own can be changed. Followed playlists can be saved or removed.

## Checking it on your computer

Settings has **"Check that [service] works"**. It tries each feature against the real service and writes `check-youtube-music.txt` or `check-tidal.txt` in the app's settings folder. The file holds counts, timings and error messages, with no account names or passwords.

An option, off by default, also tests changes to your account. It saves one song that is not already saved and removes it. It then creates a playlist called "TAORUS test", edits it and deletes it. It never touches another playlist.

From 0.4.0.0 the check also covers album facts, covers for records, 3D and the service's own switches.

From 0.3.1.0 the file starts with the version that made it, and also covers music videos, the way back to a song and playlist covers.

Results on 2026-12-28, YouTube Music: 32 of 33 on the owner's PC with 0.2.0, signed in. On Linux with 0.3.1.0, signed out, 23 of 24 lines worked, where seeking to 1:10 failed because of the limit below. Two groups were skipped: the Song and Video switch, and everything that needs an account.

On 2026-12-29 with 0.4.0.0, same place, signed out: 24 of 26 lines worked. Seeking failed because of the limit below. "Album facts for records" failed because the check itself overlooked albums made of videos, which is corrected and not run again.

### The one-minute limit

In our cloud container YouTube sends only the first 60 seconds of a song to a signed-out visitor, and refuses jumps beyond that. Chrome on YouTube's own site refused the same jumps, so TAORUS is not the cause. We think YouTube limits signed-out visitors from data centres. TAORUS says so and does not try to get around it. Playback on the owner's PC was reported as correct, but nobody has yet noted whether a whole song played to the end.

## Not tested anywhere

0.5.0.0 and later on Windows, records, videos and covers on the real TIDAL, videos with Premium, a whole song played to its end, playing and signing in on macOS, one hour of listening, real sound output on Linux, 60 fps on real hardware, several displays, screen readers.

## Known gaps

- Only the active service plays. The other stays loaded and paused. Measure memory again on real hardware.
- Closing the main window quits TAORUS and stops the music. There is no tray icon.
- The window's size and position are not remembered.
- The queue belongs to the official player, so one queue cannot mix services.
- YouTube Music uploads and TIDAL playlist folders are not shown.
- No automatic check yet that the services' pages still match our adapters.
- TIDAL on Linux may need a DRM helper. WebKitGTK in our container offers none.

## Automated checks

With 0.16.0.0, 2026-12-31: 320 tests of the interface and adapters and 98 of the core passed, and `npm run test:profiles` (one that needs the network was left out). The table is from earlier versions.

| Check | Result |
|---|---|
| `cargo test -p taorus-core` | 56 passed, and 3 in the desktop part |
| `npm test` | 160 passed with 0.11.0.0 |
| Records with stand-in music in Chrome | 26 for behaviour and 64 for turning and recovery, all passed |
| Colour themes: choosing, own colours, saving, a theme for each interface | 27 passed, in three interfaces |
| Search menus by keyboard and mouse, with sample data in Chrome | 26 passed, 13 for each interface |
| `npm run check`, `cargo clippy` | No errors or warnings |
| The same version number everywhere (`node scripts/version.mjs`) | Passes |
| Type check for Windows and macOS | Passes. This does not show that it runs |
| Release build on Windows | 0.4.0.0 built and opened. 0.5.0.0 not built there yet |

## Next

1. A measuring session of about 30 minutes on Windows, and its [report](performance/README.md).
2. Work on what the report shows, largest first.
3. Coloured records that convince.
4. Later: play one whole song to its end on each service, remember the window, add a tray icon, listen for an hour.
