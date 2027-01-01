# Architecture

Status: foundation built, 2026-12-29. What works is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). Parts marked *planned* do not exist yet.

**In the code today**

| Part | Where | Note |
|---|---|---|
| Core: types, state, capabilities, settings | `crates/core` | No Tauri types, so the shell can be replaced |
| Desktop app | `src-tauri` | Windows, messages, settings file |
| Adapters | `bridge/src/youtube`, `bridge/src/tidal` | TypeScript, because they run inside the official pages. Pure parsers are separate from page access |
| Shared state for profiles | `ui/src/lib/app.svelte.ts` | |
| The picture of a music video | `src-tauri/src/stage.rs`, `bridge/src/stage.ts`, `ui/src/kit/VideoStage.svelte` | Section "Music videos" |
| Covers for playlists without one | `ui/src/lib/covers.svelte.ts` | Section "Playlist covers" |
| Shared elements between profiles | `ui/src/lib/stage.ts` | First version: artwork, title, controls, navigation and search spring to their new places |
| Profiles | `ui/src/profiles` | One folder each: `profile.ts` says who it is, `Shell.svelte` is the interface, loaded when it is chosen |
| Records, CDs, cassettes | `ui/src/media` | [PHYSICAL_MEDIA.md](PHYSICAL_MEDIA.md) |
| Open databases and TIDAL's covers | `src-tauri/src/web.rs` | The only addresses the core asks itself, from a fixed list. MusicBrainz once a second |
| Settings | `ui/src/kit/Settings.svelte` | [SETTINGS_MAP.md](SETTINGS_MAP.md) |
| SQLite, Last.fm, Discord, media library | | *Planned* |

**Changes from the proposal below**

- The queue belongs to the official player for now, and the core mirrors it. YouTube Music builds its own queues, and fighting it would break shuffle and radio.
- Provider descriptions live in Rust, and page adapters in TypeScript, instead of one Rust trait per provider.
- A capability has a fourth state, *untested*, so the interface never promises something nobody has seen work.
- A service's page stays loaded once opened, paused, instead of only the active one being loaded.

**Direction, clarified by the owner on 2026-12-27:** an unofficial client for TIDAL and YouTube Music, like SONE and YouTube Music Desktop. This replaces the earlier "official streaming APIs only" choice. The proposed method is to run each service's official web player in the background under our own interface. See [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md).

## Shape

```
 Frontend (web view, TypeScript)
 ┌──────────────────────────────────────────────────────────┐
 │ Profiles: TIDAL-inspired · YT-inspired · later: Y2K...    │
 │ ───────────────────────────────────────────────────────── │
 │ Stage engine (identity, layout, springs)  Component kit   │
 │ Artwork and 3D engine (WebGL2)            View state      │
 └───────────────▲──────────────────────────────┬────────────┘
                 │ typed events                 │ typed commands
 ┌───────────────┴──────────────────────────────▼────────────┐
 │ Rust core: playback · queue · library · accounts · policy │
 ├───────────────┬───────────────┬──────────────┬────────────┤
 │ Adapters      │ Playback      │ Storage      │ Integrations│
 │ TIDAL         │ TIDAL web     │ SQLite       │ Media keys  │
 │ YouTube Music │ player, hidden│ cover cache  │ Last.fm     │
 │ later: others │ YT Music, same│ credentials  │ Discord     │
 │               │               │              │             │
 └───────────────┴───────────────┴──────────────┴────────────┘
```

The core is the single source of truth. The frontend shows state and sends commands. A profile never talks to a provider, and an adapter never knows which profile is active.

## Modules

| Module | Responsibility | Must not |
|---|---|---|
| `core` | Domain types, commands, events, policy | Depend on Tauri or a provider |
| `providers/*` | One adapter each: login, search, library, media resolution | Share provider types with the core |
| `playback` | Transport and queue over interchangeable backends | Assume audio is accessible |
| `library` | Playlists, favourites, sync, local index | Merge provider data where rules forbid it |
| `accounts` | OAuth, token refresh, credential store | Expose tokens to the frontend, except where an official web SDK requires one |
| `storage` | Settings, cache with per-provider retention | Keep data past its policy |
| `integrations` | Media keys, Last.fm, Discord, MCP | Block playback on failure |
| `ui/stage` | Element identity and transitions | Know about providers |
| `ui/media` | Artwork colour, textures, vinyl, CD, cassette | Alter artwork when policy forbids it |
| `ui/kit` | Accessible behaviour without styling | Define a look |
| `ui/profiles/*` | Complete visual systems | Hold business logic |

## Player bridge

Each hidden player gets a small script we inject. It is the only code that knows the website.

```
Interface ⇄ Rust core ⇄ provider adapter ⇄ bridge script ⇄ hidden web player
```

- Commands carry an id and are confirmed by the player or time out. The interface never assumes success.
- The bridge reports normalised state: track, position, playing, buffering, ad, signed in, error.
- Search suggestions are their own request, separate from search. The interface waits briefly after each key, drops answers to older text and keeps recent ones for three minutes. Each profile draws its own menu over this shared logic.
- Page-specific knowledge lives in one folder per provider. A daily automated check is planned. Until then the listener can run a check from Settings.
- The bridge exposes a fixed list of commands. The hidden page cannot call the rest of the app.
- Only the active provider's player makes sound.
- An adapter may use another backend later (for example an official key and a Rust audio engine) without changes to the core or the profiles.

## Media types

An item is a `track`, `video`, `album`, `artist`, `playlist` or `mix`. A video is not a track with another picture: it has a wide thumbnail, its own address and save type, and no lyrics on TIDAL.

What is playing is a separate question, because the same YouTube Music song can play as sound or as film:

| Field in the playback state | Meaning |
|---|---|
| `picture` | A film is on screen in the official player right now |
| `modes` | Which of Song and Video the service offers for this item and account. Empty hides the switch |
| `mode` | The one in use |

Each adapter answers these in its own way. YouTube Music reads its player's response and its own switch. TIDAL reads the type of the item.

## Music videos

The official player shows the film itself. TAORUS moves that player's view into its own window and puts it where the profile wants it. The film is never copied, decoded or recorded, so copy protection and adverts stay as they are.

```
Profile draws an empty frame → VideoStage measures it → Rust places the player's view there
Bridge hides the rest of the page → turns clicks and keys on the film into gestures for TAORUS
```

- The view lies above the interface. It steps aside while a menu, dialog or search list is open, and a still image takes its place.
- Leaving the player page hides the view. Playback does not stop.
- During an advert, clicks go to the official page, so its own buttons work.
- Windows, Linux and macOS each have their own few lines for placing the view. Linux has run. Windows and macOS are type-checked.

**Alternatives we rejected:** copying frames into our own canvas fails with copy protection and costs performance. A separate video window breaks the layout. The services' embedded players lack the catalogue or full length.

**Cost:** a film cannot be drawn on a 3D object or blended with effects. A profile that wants that needs another way to play.

## Artist pictures and concerts

An addition to a service's own artist page, never a provider: it has no playback commands and cannot hold a page back.

| Part | Where |
|---|---|
| Finding the artist's number, reading the page, choosing the video file | `ui/src/media/artist.ts` |
| Following the artist that is open, keeping answers for a day in memory | `ui/src/lib/artist.svelte.ts` |
| Picture and film, lettering, dates | `ui/src/kit/ArtistBackdrop.svelte`, `ArtistName.svelte`, `Concerts.svelte` |
| The one address that may be asked | `src-tauri/src/web.rs` |

- An interface takes part by using these parts. TIDAL Default and YouTube Music Default do not, so they send no such request.
- Identity does not depend on the service that plays. First the service's artist number is looked up in MusicBrainz and Wikidata at the same time. When neither knows it, the name together with the artist's own albums decides: a candidate must share albums with the page that is open. A name alone is never enough. When several Apple numbers remain, Apple's public catalogue lookup compares their albums.
- The name on the page must be one of the artist's known names. Links on the page keep leading to the service that plays.
- A found number is kept for 60 days and a page for a day, for at most 60 artists, on this computer (`taorus.artists`).
- Pictures are asked for in the size of the window, as WebP. The film is one silent H.264 file of up to 1280 pixels, played as it is. It loads after the photograph, plays only while it is in sight, and is let go with the page. It does not play with "Reduce motion".
- Three different messages: dates, "No upcoming dates listed", and nothing at all when the page could not be read.
- Not taken: Apple's biographies and other texts.

## Albums, whichever service

`Page.album` carries `AlbumInfo`: facts, not sentences. Each adapter fills in what its service says and leaves the rest empty. `albumView()` in `ui/src/lib/album.ts` writes the lines for every interface. A new service only has to fill in the facts.

`Request::Compilation` asks for the parts of a long video. Only an adapter with the feature `Chapters` answers, today YouTube Music. Reading times from text is in `bridge/src/chapters.ts` and knows no service. A part is a place in the original video, never a track of its own.

## Photographs from the web

`src-tauri/src/photos.rs` asks Tavily and Gemini and checks the choice. The interface may only load addresses that the search returned, through `src-tauri/src/web.rs`, which refuses private hosts, redirects and files that are not pictures. Another search service can take Tavily's place in that one file.

## Requests

Every question from the interface to a service goes through `ui/src/lib/requests.ts`.

| Priority | What |
|---|---|
| 0 | Playing, choosing a song, proposals while typing, opening a page |
| 1 | What the open page needs |
| 2 | What the listener opened beside it: lyrics, credits, queue |
| 3 | Album facts for records, artist pictures |
| 4 | Renewing in the background |

- The same question asked twice while the first is on its way gets one answer. Changing a service drops what waited for the old one, and an answer that comes too late is not shown.
- A page seen before is shown at once. After five minutes it is renewed quietly. The first page of each service is kept on disk without account data beyond what it shows, and removed at sign-out.
- After nine seconds a page says that it takes longer than usual and offers "Try again". Nothing is repeated by itself without end.

## Hidden pages at rest

The official pages keep their windows hidden. On Windows a hidden window's page still counts as visible, so it keeps drawing.

- **At rest** (`bridge/src/rest.ts`): Apple Music, Spotify and Deezer pages are not laid out or drawn while hidden. On TIDAL and YouTube Music only silent decorative films are paused. Sound, queue and the page's own functions go on. Showing the page, for signing in, ends the rest first.
- **Asleep** (`stage.rs`, Windows only): a service that is not in use and has not played for half a minute is suspended through WebView2 (`TrySuspend`, low memory target). Choosing it wakes it. The service that is in use never sleeps. After a calm minute its page is only asked to save memory, until the next request. Both move memory out of the way, they do not free it.
- **Closed** (`Session::forgotten`, all systems): a service left for five minutes, or for 30 with a paused song in it, loses its page. Only this frees its memory. Its sign-in stays, because that belongs to the profile folder. Choosing it opens the page anew, while the interface shows the kept home page.

## Measuring

`src-tauri/src/measure.rs` reads all processes that TAORUS started every two seconds, and `ui/src/lib/watch.svelte.ts` notes kinds and durations beside it. See [performance](performance/README.md).

## Playlist covers

The adapter gives a playlist's own picture, or nothing. When there is nothing, the interface asks the adapter for the covers of its tracks and draws a 2 by 2 collage. One component, `Artwork`, does this everywhere, so a playlist looks the same in each place.

- The adapter returns up to eight covers, so a missing one can be passed over.
- The answer is kept on the computer: three days when there are covers, one hour when there are none. At most 400 playlists. The images themselves are cached by the web view.
- Editing a playlist marks its answer as old. Opening one refreshes it for free.
- Lookups run one at a time and wait while the listener is doing something.

## Service settings

An adapter lists the switches the account has, with the service's own words, and changes one by its id. It reads the value back before it reports success. The core and the interface know nothing about any single switch. Settings that TAORUS cannot change are listed by name in the provider's description and lead to the official page.

## Ready for more services

Deezer, Spotify and Apple Music have adapters and are offered behind the switch for services still being tested. See [NEW_PROVIDERS.md](NEW_PROVIDERS.md). This is what the code already has, and what they would need.

| Already independent of the service | Needed for each new one |
|---|---|
| Interfaces, queue view, search menus, settings page, physical media, covers | An adapter in `bridge/src`, a description in `provider.rs` and an entry in `ProviderId` |
| Capabilities: a missing feature is hidden or explained | Their answers for each capability |
| Photographs of artists | The Wikidata property for the service's artist number, in `photos.ts` |
| A default interface is only a profile | Its own profile, from your screenshots |

**To settle first:** Spotify and Apple Music protect their web players with DRM. In Deezer's main scripts we found none (research of 2026-12-29). Playback of whole songs must still be tested on each system.

## Versions

`VERSION` is the only place where the version is decided. `scripts/version.mjs` copies it to Cargo, npm, the README and the status document, and `npm run check` fails when any of them disagrees or the changelog has no entry for it. Installers take it from Cargo. Settings and check reports show it.

## Capabilities and policies

A provider reports two things: what works, and what is allowed. The second matters because our research found many features that are possible but restricted.

```rust
trait Provider {
    fn id(&self) -> ProviderId;
    fn capabilities(&self, account: Option<&AccountId>) -> CapabilitySet;
    fn policy(&self) -> PresentationPolicy;
    // Optional services. None means the feature does not exist here.
    fn catalog(&self) -> Option<&dyn Catalog>;
    fn library(&self) -> Option<&dyn Library>;
    fn lyrics(&self) -> Option<&dyn Lyrics>;
    fn credits(&self) -> Option<&dyn Credits>;
    fn media(&self) -> Option<&dyn MediaResolver>;
}

enum Capability {
    Available,
    Limited(Reason),      // preview only, daily quota, visible player
    Unavailable(Reason),
}

struct PresentationPolicy {
    artwork_transform: bool,   // crop, rotate, map onto vinyl
    audio_reactive: bool,
    mix_with_other_providers: bool,
    ai_access: bool,
    cache_ttl: Option<Duration>,
    attribution: Option<Attribution>,
}
```

Capabilities can change per account and per track, so the interface reads them live. Example: if `artwork_transform` is false, a vinyl profile shows the untouched cover beside a generic record.

## Playback backends

| Backend | Used by | Transport | Audio data |
|---|---|---|---|
| TIDAL web player in a background view | TIDAL subscribers | Through the adapter | Unknown, DRM |
| YouTube Music web player in a background view | YouTube Music | Through the adapter | Likely |

Each player runs isolated from our interface and from the other. The official player decodes the audio and the Rust core coordinates. Users sign in on the official page.

The queue belongs to the official player, and the core keeps a copy that the interface shows. This was decided during the build: two queues would drift apart, and the player's own queue also gives its natural transitions. The cost is that one queue cannot mix services.

### Changing things

- Every change (queue, favourite, playlist) is a request with an answer. The interface shows it at once and puts it back if the service refuses.
- A queue change names both the position and the song. If the queue has moved on, the adapter refuses instead of changing the wrong row.
- The core refuses edits to playlists the listener does not own.
- YouTube Music changes go through the page's own data client. TIDAL changes go through the page's own store of actions, and the adapter waits for the page's request to be accepted.

## Profiles

A profile is a complete interface on top of the shared application. How the system works and why: [PROFILE_ARCHITECTURE.md](PROFILE_ARCHITECTURE.md). Which part belongs where: [PROFILE_COMPONENT_MAP.md](PROFILE_COMPONENT_MAP.md).

An earlier version of this section planned a manifest with slots, compositions and fallbacks. It was never built. Five interfaces showed that a component with full freedom is enough.

## Security and privacy

- Users sign in on the service's own page. TAORUS does not see or store the password, and the session stays in the isolated player view.
- No keys from official apps ship in TAORUS.
- Strict content security policy and minimal Tauri permissions. Provider web players are isolated.
- No telemetry.

## Decisions needing approval

| # | Decision | Recommendation | Status |
|---|---|---|---|
| D1 | How streaming is handled | Third-party client. Options T2 and Y2: official web players hidden, our own interface | **Approved 2026-12-27.** [Test results](INTEGRATION_OPTIONS.md#test-results) |
| D2 | Default interfaces | Same structure and habits as the originals, with our own brand and assets, not a close copy | Built this way. Easy to change, tell us if you disagree |
| D3 | Desktop shell | Tauri 2 with Rust, as you prefer, confirmed or rejected by the tests. If TIDAL's DRM fails on Linux, add a hidden Electron helper for TIDAL only | In use. Linux DRM and graphics speed still to validate |
| D4 | Frontend | Svelte 5, framework-free stage engine, three.js on WebGL2 | Built with Svelte 5 and three.js |
| D5 | Licence | Undecided. GPL-3.0 keeps forks open, MIT or Apache-2.0 allows any reuse. Check compatibility with provider SDK terms | Open |
| D6 | Ask TIDAL for access | On hold. The draft describes an official-API app, which is no longer the plan | On hold |

D2 protects the project from confusion with the official apps, which matters more for an unofficial client.
