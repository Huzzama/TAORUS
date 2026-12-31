# TAORUS 0.15.0.0, report

2026-12-30. The explanations, with what was there before and why it changed, are in [CHANGES_0.15.0.0.md](CHANGES_0.15.0.0.md).

"Seen on Windows" means: in the real app, with the real services, with an empty profile and **no accounts**.

**1. What was implemented.** One album page for five services, virtual albums from long videos, a photo search for the photobook, a new microphone, English everywhere.

**2. Services with the shared album page.** All five. Seen on Windows with a real album of each: name, artist, cover, songs, count and length. Full date and rights from Apple Music, Deezer, TIDAL and Spotify. YouTube Music gives only the year. Clicked songs played from Apple Music, Deezer and TIDAL as short previews. On YouTube Music an advert was running, so the song itself was not seen to start. Spotify plays nothing without an account and says so.

**3. Virtual compilation albums.** Seen on Windows: 22 and 16 songs from two real mixes, with the video's name, channel and wide picture. A video without times plays as one recording and shows no invented songs. Always called "Virtual Album".

**4. Times and jumping.** YouTube's chapters first, then times in the description, at least three that only go up. A song that starts at 957 seconds: the video stood at 958.8 two seconds after the click. The mark moved to the next song at the right time. Not tested: an advert that interrupts a jump.

**5. How Gemini is used.** Through its official API, with your key. It gets a numbered list of pictures with the text beside them, and answers with numbers. It never writes an address and sees no picture.

**6. Where pictures come from.** Tavily's web search, then Wikimedia Commons, the Cover Art Archive if you allow scans, and last the album's artwork.

**7. The limit of ten.** Ten candidates for each search, at most two searches for an album, ten photographs in the answer and in the book.

**8. Checks.** The text must name the artist. "Of this album" and "of that time" must be proven by the text. Only addresses from the search, only `https` and public hosts, only real JPEG, PNG or WebP files up to 8 MB, a minimum size, no look-alikes. Each page names its source and opens it.

**9. Microphone.** New drawing. Seen on Windows in the Deezer, Spotify and Apple Music looks. TIDAL's bar showed no lyrics button for the song we tried.

**10. English.** No Spanish is left in TAORUS's own words. Shelves of all five services were English on Windows although the test copy asked for Spanish. Deezer failed the first time and was corrected. Names of songs and playlists are not translated.

**11. Tests that were run.**

| | Linux | Windows |
|---|---|---|
| Interface and adapters | 308 passed | 308 passed |
| Core and desktop part | 90 passed, 1 left out (needs the network) | 89 passed, 1 left out |
| Type check | No errors | No errors |
| Release build | Not made | Made, 15.0 MB |

**12. What needs an account or key.**

| | Needs |
|---|---|
| Photographs from the web | Your Tavily and Gemini keys, and the switch in Settings, Physical media |
| Playing on Spotify, whole songs on the others | Your accounts |
| Song mode without the black area | Your account, as the switch did not appear signed out |
| English names in your YouTube Music library | Your account |

**13. Known limits.** YouTube's chapters come from an address that is not documented and may change. There is no promise that official photoshoots are found. Adverts play as on YouTube. In the Apple Music look, a shortened description can end with a line that holds only "…". Linux and macOS were not run with this version.

**14. Files and documents.** 93 source files were new or changed in the main part of the work. Most important: `src-tauri/src/photos.rs`, `web.rs`, `research.rs`, `bridge/src/chapters.ts`, `ui/src/lib/album.ts`, `ui/src/lib/virtual.ts`, `ui/src/media/photos.ts`, `ui/src/kit/Parts.svelte`, `ui/src/kit/AlbumLink.svelte`. Documents: CHANGELOG, README, this report, CHANGES_0.15.0.0, IMPLEMENTATION_STATUS, BOOKLET_AND_RESEARCH, PHYSICAL_MEDIA, ARCHITECTURE, PROVIDER_CAPABILITIES, SETTINGS_MAP.

**15. Version.** 0.15.0.0. A minor version, because it adds functions and removes none.

## In one table

| State | What |
|---|---|
| Tested and verified | Album pages, virtual albums and jumping, photobook without keys, microphone, English signed out |
| Implemented, not verified by eye | Song mode without the black area |
| Requires a real account | Playing on Spotify, whole songs, English in your library |
| Requires API keys | Photographs from the web. **Tested with invented answers only** |
| Blocked by an external service | Reading Instagram and X directly |
| Not implemented | A sure source of official photoshoots |
