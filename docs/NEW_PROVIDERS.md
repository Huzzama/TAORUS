# Adding Spotify, Apple Music and Deezer

Updated 2026-12-30. What the services allow, with sources, is in [NEW_PROVIDERS_RESEARCH.md](NEW_PROVIDERS_RESEARCH.md). This page is about TAORUS itself.

**Deezer, Spotify and Apple Music can be chosen after switching on "Show services that are still being tested"** in Settings, General. They stay behind that switch until playing and the library have been seen working with an account.

## Does the present structure fit?

Yes, and it stays. A service consists of:

| Part | Where | For a new service |
|---|---|---|
| Description: name, library, what works and what does not, with reasons | `crates/core/src/provider.rs` | New entry |
| Hidden official page | `src-tauri/src/players.rs`, `capabilities/players.json` | New entry and address |
| Adapter: turns the page's data and controls into TAORUS requests | `bridge/src/<service>/` | New folder |
| Interface | `ui/src/profiles/<service>/` | New folder, after the references are complete |

Shared, and not copied for a service: queue and playback state, search field, menus, lyrics, settings, records, CDs and cassettes, posters, booklets, music video stage, the service check.

Each service has its own window, sign-in, library and playback state in the core. Requests carry the service they are for, so switching cannot mix two accounts.

## What has to change

1. **Known and offered services are two lists.** Done. What is offered depends on the switch in Settings. A saved choice that is not offered falls back to YouTube Music.
2. **Two small tables that name each service:** the artist's address for MusicBrainz (`story.ts`) and Wikidata's field (`photos.ts`). Done for all three.
3. **Loading a cover for drawing.** The image hosts of all three allow it directly.
4. **Unload what is not in use.** Two loaded services stay in memory now. Five would not fit.
5. **Artist extras** (videos, name logo, concerts) come from their own part of the core that has no playback commands, so they can never change what plays. TIDAL Default and YouTube Music Default do not use them.
6. **Sign-in windows.** Done in 0.7.1.0 for Google, Apple and Facebook, while the official page is in sight.

## Signing in to Deezer in your own browser

Looked into on 2026-12-30, and **not possible at present**:

- Deezer gives no new app access to private persons. Its community manager confirmed this in October 2025, and on 29 December 2026 called the approach under review. Without an app of our own there is no address that Deezer would send the browser back to.
- Even with an app, the sign-in would not help. Deezer's support page says its interface never hands out whole songs, and its web player for other sites is limited to 30 seconds without a contract.
- A sign-in made in another browser stays in that browser. Moving it would mean copying its cookies, which TAORUS does not do.

Instead, the sign-in happens on Deezer's own page inside TAORUS. If Deezer opens registration again, an adapter for the official interface can stand beside this one.

## How the Apple Music adapter works

- Apple's page carries MusicKit, Apple's documented player for the web. The adapter uses its public functions: play, queue, volume, and `api.music` for reading. It reads no token and keeps none.
- Signed out, songs play as samples of 90 seconds and videos as samples of 30. Linux's web view reports the length of the whole song for a sample, so TAORUS shows 90 seconds there.
- Stations, the library and Apple's lyrics need an account. Without one TAORUS says so. Lyrics then come from LRCLIB.
- Editors' pages (New, Radio, categories) use the addresses that Apple's own page uses. They are not documented and can change.
- Sign-in happens inside Apple's page. It needs no second window.
- Apple's terms allow access only with Apple's own software. An account can be closed for breaking them.

## First survey of the three

From the days before the adapters. The present state is in [implementation status](IMPLEMENTATION_STATUS.md).

| | Spotify | Apple Music | Deezer |
|---|---|---|---|
| Account for testing | Free | Paid | Paid (Premium) |
| Official page loads in the Linux web view | Yes, signed out | Yes, signed out | Yes, signed out |
| Copy protection found by the page | None in Linux's web view | None in Linux's web view | None needed, as far as we found |
| Playback in a hidden window | Not tested | Not tested | **Linux: yes, 30-second samples, signed out.** Whole songs, macOS and Windows not tested |
| Reads albums, artists, playlists | No | No | **Yes, from real answers.** Eight tests |
| Reads search and Explore | No | No | **Yes, from real answers** |
| Reads credits | No | No | Yes, from a real answer |
| Reads lyrics | No | No | Written from the known format. No real answer seen, because it needs an account |
| Playback, queue, mixes | No | No | **Yes, on the real page, signed out** |
| Sound quality | No | No | Built, not tested. Needs the paid account |
| Library, saving, own playlists | No | No | No |
| Interface | References complete | Waiting for references | References complete. Design starts when all three are |

The playback test is in `spikes/new-services`. It decides the order: a service that cannot play in the web view of a system is marked as unavailable there, with the reason.

## How the Deezer adapter works

- **Playing and queue:** the page's own player object, `dzPlayer`. Adding to the end uses the page's own insert place, because its plain "add to queue" puts a song before the rest of the album.
- **Reading:** the hidden page is moved to an album, artist or search, and the answer it asks for is read on the way (`answers.ts`). TAORUS sends no questions of its own and copies no token. Pages are kept for ten minutes.
- **Limits:** a playlist shows its first 40 songs, though all of them play. Lyrics come only for the song that plays. A mix cannot be jumped in without a paid account.

## How the Spotify adapter works

- **Playing, queue, likes, playlists:** the page registers its own services in one place. TAORUS calls the ones for the player, volume, library and playlists. It never asks for the ones that hold tokens or the account, and a test checks that.
- **Reading:** as with Deezer, the hidden page moves and the answer it asks for is read on the way. Answers the page kept from an earlier start are read from its own store.
- **Limits:** a playlist loads 50 further rows at a time. An album shows its first 50 songs. Lyrics come only for the song that plays. A Free account has Spotify's own limits and adverts, and buttons follow what the page allows at that moment.
- Spicetify's public documentation helped to name the services. No code was taken from it.

## Risks and upkeep

All three use the official web page in a way the services do not support. A change to their page can break an adapter at any time, and they may limit an account. Every adapter keeps the page's shapes in one file (`parse.ts`) with tests on real answers, so a break is found and repaired in one place. The check in Settings shows which part stopped.
