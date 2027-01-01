# Spotify, Apple Music and Deezer: research

Checked 2026-12-29, for sections 5 to 8 of the owner's brief. This is a technical reading, not legal advice. Nothing here has been built.

How sure we are:

- **Seen**: we loaded the service's public page or script ourselves, signed out, from a Linux cloud computer.
- **Official**: the service's own document says so.
- **Reported**: someone else says so, and we did not check it.
- **Expected**: our inference. Test it before relying on it.

## Summary

| | Spotify | Apple Music | Deezer |
|---|---|---|---|
| Recommended method | Official web player, hidden | Same | Same |
| Why not the official API | Playback is Premium only, and so is owning a developer app | Needs a $99 a year membership and a signing key we cannot ship | Closed to new apps, and its future is unclear |
| Works with the owner's account | Free: yes, with adverts | Paid: expected | Paid: expected |
| Copy protection in the player's code | Widevine, PlayReady, FairPlay | Widevine, PlayReady, FairPlay | None of these found |
| Windows (WebView2) | Reported working, signed in, 20 minutes | Not proven, conflicting reports | Expected |
| Linux (WebKitGTK) | Needs the Electron helper | Needs the Electron helper | May work without it |
| Best quality on the web player | AAC 128 (Free), 256 (Premium) | AAC 256 | HiFi reported, not confirmed on the web |
| Main risk | Terms forbid scraping and look-alike software | Terms forbid access with software that is not Apple's | Terms forbid automated harvesting |

**This corrects ARCHITECTURE.md**, which says all three protect their web players with DRM. Deezer appears to use its own encryption instead of the browser's DRM.

**Suggested order:** Spotify first, as planned. Run the short Apple and Deezer playback tests at the same time, because they decide whether those two interfaces are worth drawing.

## Choices that are the owner's

1. **Where Apple's artist video, name logo and concerts come from.** See [Artist enrichment](#artist-enrichment). **Decided by the owner on 2026-12-29: option A, Apple's public artist pages, with the limits listed there.**
2. **Linux.** Spotify and Apple Music need the hidden Electron helper already foreseen for TIDAL. It could now serve three services instead of one. It can wait until the Windows versions work.
3. **Accounts.** All three services can suspend an account for breaking their terms. We recommend testing with an account the owner can afford to lose, especially for Apple, where the same Apple Account may hold purchases and iCloud data.

Using the hidden web player for all three follows the decision the owner approved on 2026-12-27 for TIDAL and YouTube Music, so it is not listed as a new choice.

---

## Spotify

### Official routes, and why they do not fit

| Route | Finding |
|---|---|
| Web API | Official: the Personal tier is for hobby use and up to 5 users ([8 December 2026](https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers)). Reported: the app's owner needs Premium, so **the owner's Free account could not own the app** ([summary](https://imisofts.com/blog/spotify-api/)) |
| Business tier | Official: for registered businesses, after identity checks. The old rule of 250,000 monthly users is gone |
| Web Playback SDK | Official: [Premium required](https://developer.spotify.com/documentation/web-playback-sdk) |
| Soloist, the official player without an interface | Official: [Premium needed to set it up](https://developer.spotify.com/blog/2026-08-13-introducing-spotify-soloist). It offers lossless and a local control API. Worth a second look if the owner gets Premium |

The [Developer Policy](https://developer.spotify.com/policy) that takes effect on 7 January 2027 also forbids replacing Spotify's core experience, combining it with another service's content, and syncing sound with visual media. It governs apps that use the developer platform.

### Free and Premium on the web player

| | Free | Premium |
|---|---|---|
| Choose any song | Reported yes on desktop and web | Yes |
| Adverts | Yes. TAORUS must leave them alone | No |
| Quality | Official: [AAC 128](https://support.spotify.com/us/article/audio-quality/) | Official: AAC 256. Lossless is listed only for the installed apps |
| Quality choice | Official: none on the web player. **Seen 2026-12-29** in a Free account: a field set to "Automatic". What it offers is unknown | Not seen |
| Skips | Reported 6 an hour on mobile. Not confirmed for desktop | Unlimited |
| Daily limit | Spotify staff say none, some users disagree ([thread](https://community.spotify.com/forum/en/discussion/6534379/is-there-a-daily-limit-on-songs-i-can-play-using-the-free-plan)) | None |
| Lyrics | [Reported](https://www.idropnews.com/news/spotify-brings-back-lyrics-for-free-users/218735/) in 2024: a monthly limit few would reach | Yes |

TAORUS should read these limits from the player when they occur, not hard-code them.

### Does the hidden player work?

- **Windows:** [OmniDeck](https://github.com/poli0981/OmniDeck/pull/13) reports Spotify's web player signed in and playing for about 20 minutes in WebView2, with Widevine and PlayReady available and no special settings. [Rustify](https://github.com/new-Sinote/Rustify) ships on the same method and supports Free. Neither shows our exact case, a hidden window under another interface.
- **macOS:** [Pake](https://pake.run/blog/spotify-desktop-app) reports that protected songs stall at 0:00 in the system web view.
- **Linux:** the same page reports that WebKitGTK normally fails. This matches our own test, which found no DRM at all.
- **Sign-in:** Pake reports that email sign-in works, while "Continue with Google" may be refused inside an app.

### What the page offers an adapter (Seen in its code)

- One data service with named requests, including `home`, `queryArtistOverview`, `getAlbum`, `fetchPlaylist`, `fetchLibraryTracks`, `searchSuggestions`, `recentSearches`, `similarAlbumsBasedOnThisTrack`.
- Changes by name: `addToLibrary`, `removeFromLibrary`, `addToPlaylist`, `removeFromPlaylist`, `moveItemsInPlaylist`.
- Lyrics, track credits, queue and concert views.

Use the TIDAL approach: open pages in the official player and read the answers it loads for itself. Do not take the page's access token or repeat its requests outside it.

### Capabilities to declare at first

| Feature | Start as | Note |
|---|---|---|
| Playback | Limited | Adverts on Free |
| Seek, volume, shuffle, repeat, queue | Untested | Test each on Free, since limits may differ |
| Home, search, artist, album, playlist, library, save, playlists | Untested | The requests exist in the code |
| Lyrics, synced lyrics, credits | Untested | The code exists, but access may depend on account and song |
| Audio quality | Limited | Display only |
| Video | Untested | The page has settings for music videos |
| Visualizer | Unavailable | Expected, because the sound is protected |

### Interface

Reference: [spotify-artist-signed-out.png](images/spotify-artist-signed-out.png). Seen, at 1440 pixels wide:

- Black window with separate rounded dark panels: library on the left, content in the middle, a "now playing" panel that opens on the right.
- Home button and a large rounded search field centred in the top bar.
- Artist page: wide photograph, very large heavy name, monthly listeners, a round green play button, then Popular with play counts.
- Colour from the picture fades down into the page.

Spotify's [user rules](https://www.spotify.com/us/legal/user-guidelines/plain/) forbid software "substantially similar in its expression", scraping and blocking adverts. Keep the structure and habits, with our own icons, font, green and name.

**For artist enrichment:** Spotify Default gets the richer artist page. When there is no match, use Spotify's own photograph.

---

## Apple Music

### Official route

- MusicKit and the Apple Music API need a token signed with a private key from a paid developer membership. [Tokens last at most 6 months](https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens.md). The membership [costs $99 a year](https://sonovault.now/apple-music-api). An Apple Music subscription does not include it.
- The key cannot ship in an open-source app. A token service would need a server, which conflicts with the local-first goal.
- **Artist video is not in the official API.** An Apple engineer said so [in February 2022](https://developer.apple.com/forums/thread/696843). We found nothing newer.
- Reported: the agreement does not allow artwork and text apart from playback or playlist management. That would rule out enriching other services through the official API.

### Does the hidden player work?

| System | Finding |
|---|---|
| Windows | **Conflicting.** Sidra's author [reports](https://marius.blog/sidra-apple-music-linux/) that system web views could not run Widevine on any system. OmniDeck found both Widevine and PlayReady in WebView2, but tested only Spotify. Apple's player also names PlayReady |
| macOS | Not proven. FairPlay is in the player's code |
| Linux | Works in Sidra with the castLabs Electron build. AAC only |

Quality: Apple's player code lists 64 and 256 (Seen). The code also mentions lossless, and sources disagree on whether any browser gets it. Do not promise it.

### What the public artist page contains

Seen on `music.apple.com/us/artist/…`, signed out, without any key. The page carries its data as JSON in an element named `serialized-server-data`.

| Field | What it is |
|---|---|
| `artistLogo` | **The artist's name in their own lettering**, as a transparent picture (2863 pixels wide for Post Malone). This is the "typography" the owner likes. It is an image, so no font is needed |
| `wideVideoArtwork`, `videoArtwork` | Moving backgrounds, 16:9 and square, up to 1920 by 1080 in the list we read. Not encrypted, and other pages may load them |
| `wideArtwork`, `artwork`, `colorBackdropArtwork` | Photographs, each with matching text and background colours |
| `titleBadge` | "Upcoming Concerts", when there are any |
| `bio` | Apple's own editorial text. Do not copy it into other interfaces |
| Sections | Latest release, top songs, essential albums, albums, singles, music videos, concerts, playlists, appears on, similar artists |

**Not every artist has these.** In 13 well-known artists, taken from Post Malone's page and its similar artists:

| | Count |
|---|---|
| Name as a picture | 7 of 13 |
| Moving background | 7 of 13 |
| Concert list | 8 of 13 |

The Weeknd, G-Eazy, Tyla Yaweh and Halsey had none of the three. Smaller artists will probably have fewer. The page needs a design that looks finished with only a photograph and set text.

### Lyrics

The player's code handles timed lyrics (Seen). Which songs have them, and whether timing is per word, needs a signed-in test.

### Terms

Apple's [terms](https://www.apple.com/legal/internet-services/itunes/ag/terms.html), updated 14 September 2026, are the strictest of the three:

- "You may access our Services only using Apple's software."
- No software or automated process to "scrape, copy" any part of the content or services.
- Apple may end the Apple Account without notice.

### Interface

Reference: [apple-music-artist-signed-out.png](images/apple-music-artist-signed-out.png). Seen:

- Translucent sidebar with Search, Home, New and Radio. The artist's picture runs behind it.
- The moving picture fills the top of the page. Centred over it: concert badge, name logo, then information, play and favourite.
- The whole page takes its colour from the picture.
- A floating rounded player at the bottom instead of a full-width bar.

---

## Deezer

### Developer platform

- New apps are not accepted. A user [reports](https://en.deezercommunity.com/features-feedback-44/deezer-api-shutdown-in-january-2027-why-has-there-been-no-formal-announcement-83774) that this has lasted two years.
- On 19 December a community manager reportedly said that the developer site and open API access would end in January 2027. We could not read that message.
- **Newest, 29 December:** a community manager wrote that the timeline and approach are being reviewed, and that listeners are not affected. So January is no longer certain.
- `api.deezer.com` still answered us today (Seen). **Build nothing on it.**

### Does the hidden player work?

- We searched the player's main scripts and found no Widevine, PlayReady or FairPlay. We did find Deezer's own scheme, `BF_CBC_STRIPE` (Seen). Parts loaded later were not checked.
- So Deezer has the best chance of playing in plain WebKitGTK on Linux (Expected). A project named [deezer-tauri](https://github.com/lsnepomuceno/deezer-tauri) uses Tauri 2 on all three systems. We could not open its page to see how well it works.
- The official player must do the decrypting. Several projects decrypt Deezer's files themselves. TAORUS must not, since the [terms](https://www.deezer.com/legal/cgu) forbid getting around the protection.

### What the page offers an adapter (Seen in its code)

- A global player object, `dzPlayer`, with calls such as `getCurrentSong`, `getTrackList`, `getPosition`, `getVolume`, `setIndexSong`, `isPlaying`. It is the easiest control surface of the three.
- Pages carry their data in `__DZR_APP_STATE__`. Artist pages include top songs, albums, playlists, related artists and biography.
- Requests by name: `song.getLyrics`, `radio.getUpNext`, `song.addFavorites`, `playlist.addSongs`, `playlist.updateOrder`, `search.music`.
- Synced lyrics have their own field, `LYRICS_SYNC_JSON`.

### Quality and features

- Official: HiFi now goes [up to 24-bit, 192 kHz](https://en.deezercommunity.com/product-updates) on eligible plans, chosen in the player's audio settings on desktop. **Seen 2026-12-29** in a paid account's web player: Standard 128 kb/s, High 320 kb/s and HiFi up to 24-bit, 192 kHz. What really arrives has not been measured.
- Music videos: Post Malone's page answered "No video for this artist". Start video as unavailable.
- Visualizer: may be possible, since no browser DRM was found. Test it.

### Terms

Mildest wording of the three. They forbid harvesting data automatically, getting around protection to download files, and artificial plays. Deezer can suspend an account without notice.

### Interface

Reference: [deezer-artist-signed-out.png](images/deezer-artist-signed-out.png). A cookie window covers part of it. Seen:

- Near-black, violet accent, condensed heavy headings.
- Sidebar with Home, Explore and playlists. Since September 2026 the library sections also live there.
- Round artist picture, a Mix button and tabs (Discography, Top tracks and more).
- Full-width player at the bottom with audio settings beside the volume.
- Listeners can choose one of 14 accent colours. This would be a good native setting for Deezer Default.
- Flow, Deezer's endless personal mix, is its signature feature and belongs at the top of Home.

---

## Artist enrichment

### Matching the artist

Never match by name alone. MusicBrainz stores each artist's links to the services and can be asked by link.

1. **Ask MusicBrainz for the service's artist address.** Tested with Post Malone. His Deezer, Spotify and Apple Music links led to entries for him. His MusicBrainz entry lists TIDAL, YouTube Music, Spotify, Deezer and Apple Music, plus Bandsintown, Ticketmaster, Songkick and Wikidata.
2. **Otherwise, Wikidata by the service's number.** `photos.ts` already does this for two services. The expected property numbers are Spotify P1902, Apple P2850 and Deezer P2722. Confirm them, because Wikidata was too busy to answer us.
3. **Otherwise, same name and at least two shared releases** (title and year, or barcode when known).
4. **Otherwise, show nothing extra.** Also stop when one link belongs to several artists.

MusicBrainz asks for about one request a second and a named client. It answered "busy" to some of our few requests, so retry gently, and keep a match for 30 days. Let the listener say "this is the wrong artist", and remember it.

### Getting the material

| Option | Gives | Cost |
|---|---|---|
| **A. Apple's public artist page, when an artist is opened** (chosen by the owner) | Video, name logo, photographs, concerts | Against Apple's terms on scraping. Can break with any site change |
| B. The same, only while Apple Music is the active service | The same, only in Apple Music Default | Same terms. Loses what the owner asked for in Spotify and Deezer |
| C. Open sources only | Wikimedia photographs, already built | No video, no logo. No concerts without a separate key |

Limits that go with A:

- A switch in Settings that explains what is contacted, **off until the listener turns it on**.
- Signed out, separate from any Apple Music session, so the request does not carry the listener's account.
- One page for each artist the listener opens. No lists, no loading ahead.
- Keep the answer for a day. Never save the video.
- Apple's [robots.txt](https://music.apple.com/robots.txt) allows artist and concert pages, and disallows search and `/v1/` and `/api/`. Stay on the allowed pages. This is why matching goes through MusicBrainz.
- Credit "Artist images from Apple Music".

**Built in 0.11.0.0** after the brief of 2026-12-30, which asks not to scrape indiscriminately: one page for one opened artist, nothing in advance, no texts, off by default. See [architecture](ARCHITECTURE.md#artist-pictures-and-concerts). hls.js was not needed.

### Shape in the code (proposal)

```
Profile asks for enrichment ─► Rust `enrichment` module
                               ├─ identity: service + artist number → known links
                               ├─ visuals:  source → logo, video, photographs, colours
                               └─ events:   source → list, or a reason
```

- It is not a provider. It has no playback commands, so it cannot change what is playing.
- Fetch in Rust. Apple's page did not offer cross-site access to our interface, while its video server did.
- Each profile declares whether it uses enrichment. TIDAL Default and YouTube Music Default declare no, and a test should check that they send no such request.
- Everything is optional: `logo?`, `video?`, `photos[]`, `colours?`. The profile is drawn from the service's own data first, and the extras fade in.
- The video is an HLS stream. WKWebView plays that directly. WebView2 and WebKitGTK need hls.js or similar (check its licence).
- Choose a 720p stream, always silent. Pause it when out of sight or when a music video plays. With "Reduce motion", show the still frame that comes with it.

---

## Upcoming concerts

| Source | Finding |
|---|---|
| **Apple Music's public pages** | Seen: date, time zone, venue, address and a ticket link. The data is [Bandsintown's](https://www.prnewswire.com/news-releases/bandsintown-powers-concert-listings-on-apple-music-with-the-release-of-ios-26-4--302727486.html). Comes with option A |
| **Bandsintown API** | Official: [only for artists and people working for them](https://corp.bandsintown.com/data-applications-terms), unless approved. The owner could ask. Its ticket link must stay the main one |
| **Ticketmaster Discovery API** | Official: [5,000 requests a day and 5 a second](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/), with cancelled and postponed marked. Free key. Only events it lists. A key shipped in an open-source app is public and shared by everyone |
| Songkick | Reported: [paid partners only](https://maviapi.com/blog/event-and-concert-data-apis), no hobby projects |

**Recommendation:** use Apple's page, since option A was chosen. Ticketmaster with the listener's own free key is the fallback. Asking Bandsintown for approval costs nothing and would be the cleanest long-term source.

Rules for the interface:

- Three different messages: a list, "No upcoming dates listed", and "Concerts could not be loaded". Never write "no concerts", because a missing list may only mean missing data.
- Show the time in the venue's time zone. Example seen: `2027-01-01T05:00:00Z` with `America/Denver` is 31 December, 10 PM.
- Hide a date once it has passed, even when it is still stored. Refresh once a day.
- Link to the event page we were given. Never build a ticket address ourselves.
- Apple's own page offers "Add to Calendar". Leave it out, as the owner asked.

---

## Tests to run first, on the owner's PC

Extend `spikes/hidden-player`. Each takes a few minutes, and the owner signs in on the official page.

| # | Test | Decides |
|---|---|---|
| 1 | Spotify Free, hidden: a full song, an advert, then next, seek and a chosen song | Whether Spotify can start |
| 2 | Apple Music, paid, hidden: more than 30 seconds of a song | Whether Apple Music works in Tauri on Windows |
| 3 | Deezer, paid, hidden: a full song, and the quality reported | Whether HiFi reaches the web player |
| 4 | Deezer in WebKitGTK on Linux, with an account | Whether Linux needs the helper for Deezer |
| 5 | Can a canvas read each service's covers? | Vinyl, CD and cassette |
| 6 | Memory with one player loaded, then two | Whether to unload the service not in use |

**About memory:** TAORUS keeps each opened service loaded. With five services and about 1.4 GB seen already, that will not scale. We suggest unloading a service some minutes after switching away. OmniDeck measured 52 to 58 MB for each Widevine process alone.

## Settings for each service

| Service | Show | Leave out |
|---|---|---|
| Spotify | Plan (Free or Premium), quality as information | Quality choice, lossless, downloads |
| Apple Music | Quality, if the page offers a choice | Lossless and Atmos until seen |
| Deezer | Quality, accent colour, hiding AI music in search | 24-bit until seen |
| Shared | Artist extras on or off, concerts on or off | |

## What we could not check

- Anything that needs an account. No one has signed in to these three services for this research.
- Several GitHub pages would not load: deezer-tauri, [Lumen's hidden Spotify player test](https://github.com/Amingamerk/Lumen/pull/148), and [an Apple Music app on WebView2](https://github.com/forthehorde2333/apple-music-rs). **Read these three before starting**, since they are the closest to our method.
- Bandsintown's API reference would not load.
- Some pages were read as copies saved between October and December 2026.
- How often accounts are suspended for this kind of use. We did not find or look for figures.
