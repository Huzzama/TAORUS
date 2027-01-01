# Provider capabilities

Checked 2026-12-27. Provider terms change often, so recheck before each integration starts. This is a technical reading of public documents, not legal advice.

**This document covers the official APIs.** The current plan is an unofficial client, described in [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md).

Labels: **Confirmed** (read in an official source or official code), **Reported** (third-party or community source), **Unverified**.

## Video on the official web players

Seen while building the unofficial client, 2026-12-28.

| | TIDAL | YouTube Music |
|---|---|---|
| Music videos in the catalogue | Yes, as their own type | Yes, mixed with songs in search |
| Thumbnail | `imageId`, 3 by 2, up to 1080 by 720 | Sent with the item |
| Plays while signed out | Not tested | Yes, 480p seen |
| Song and Video versions of one track | No | Yes, through the page's switch. Off while signed out |
| Saved videos | Own list | Not checked |
| Playlist without a cover | No picture is sent for some playlists | The service sends one |

## What records and settings can use, on the official web players

Seen while building 0.4.0.0, 2026-12-29.

| | TIDAL | YouTube Music |
|---|---|---|
| Album year | Expected, not seen since the browsing was rewritten | Yes |
| Label or copyright line | Expected, not seen | Not on album pages. "Label" stays empty |
| Text about an album | Expected, not seen | Yes, for some albums |
| Covers that programs may draw with | **Unknown.** The check in Settings tells | Yes |
| Picture of the artist | Yes, on the artist's page | Yes, on the artist's page |
| Switches TAORUS can change | Autoplay, normalize volume, explicit music | Whatever yes-or-no settings the account offers |
| Crossfade | Only on TIDAL's page | Not offered |

## Albums, since 0.15.0.0

| | TIDAL | YouTube Music | Spotify | Apple Music | Deezer |
|---|---|---|---|---|---|
| Album page in every interface | Yes | Yes | Yes | Yes | Yes |
| Parts of a long video (virtual album) | No | Yes, undocumented address | No | No | No |
| Asked for English | Yes | Yes | Yes | Yes | Yes |

Which facts are filled in depends on what the service says about that album. See the tests in `ui/test/album.test.ts`.

## Summary

| | Local files | OpenSubsonic / Jellyfin | TIDAL | YouTube / YT Music | Spotify | Apple Music | Deezer |
|---|---|---|---|---|---|---|---|
| Official API | Not needed | Open | Yes | YouTube yes, YT Music none found | Yes | Yes | Closing |
| Full playback in our UI | Yes | Yes | No at standard tier; embed only | Visible player only | Premium, 5 test users | MusicKit, DRM shell needed | No |
| Raw audio for EQ / visualizer | Yes | Yes | No | No | No | No | No |
| Library and playlists | Ours | Yes | Yes | YouTube playlists | Yes | Yes | Closing |
| Synced lyrics | Files | Server dependent | Field exists | No | Not in the pages read | Unverified | Unverified |
| Credits | Tags | Tags | Yes | No | Not in the pages read | Unverified | Unverified |
| Open to a public open-source app | Yes | Yes | Needs approval | Needs quota and compliance care | Effectively no | Unclear | No |

## TIDAL (priority)

**Confirmed**
- OAuth 2.1 with mandatory PKCE for user login. [Authorization](https://developer.tidal.com/documentation/api-sdk/api-sdk-authorization)
- The API definitions cover search, albums, artists, tracks, playlists, user collections, credits, lyrics (including an `lrcText` field), play queues, ISRC, BPM and key. [SDK source](https://github.com/tidal-music/tidal-sdk-web)
- Manifests can list AAC, FLAC, hi-res FLAC and Dolby Atmos (EAC3-JOC).
- A manifest can be `PREVIEW` with the reason `FULL_REQUIRES_HIGHER_ACCESS_TIER`. The tiers are `THIRD_PARTY`, `THIRD_PARTY_PROD`, `PARTNER`, `PARTNER_TIDAL_CONNECT` and `INTERNAL`.
- The [Design Guidelines](https://developer.tidal.com/documentation/guidelines/guidelines-design-guidelines) limit playback outside TIDAL Embeds to 30 seconds. Full tracks are for subscribers inside TIDAL Embeds.

**Rules that affect this product**, from the [Developer Terms](https://developer.tidal.com/documentation/guidelines/guidelines-developer-terms) and Design Guidelines, both version 3.0 of May 2024:

| Rule (paraphrased) | Affects |
|---|---|
| Non-commercial apps only | Donations or paid features need checking |
| No product that functions substantially the same as, or competes with, TIDAL | The whole client, and TIDAL Default most of all |
| Do not alter, crop, distort, animate or overlay artwork | Vinyl, transitions, most profiles |
| Do not synchronise content with moving images or visual media | Visualizers, possibly lyric effects |
| Do not show TIDAL content next to similar services | Mixed-provider views and queues |
| No standalone experience that does not send users back to TIDAL | The whole client |
| Playback only through the official, unmodified player module | Equaliser, Rust audio engine |
| No stored databases; only temporary metadata and cover caching | Statistics, offline index |
| No use with AI services or tools | MCP |
| Production Mode requires review, including source code | Release process |

**Reported:** developers were still receiving previews and asking for a higher tier in [September 2026](https://github.com/orgs/tidal-music/discussions/398), with no reply on the copies we read. In [August 2024](https://github.com/orgs/tidal-music/discussions/40) TIDAL said it aimed to enable full playback later that year. We found no later announcement.

**Unverified:** which tier each scope needs, whether lyrics are returned at the standard tier, and whether the embed can be controlled from a host page. Its overview documents no control API.

**Existing unofficial clients:** [High Tide](https://github.com/Nokse22/high-tide) advertises full lossless playback using the community `tidalapi` library, and [tidal-hifi](https://github.com/Mastermindzh/tidal-hifi) runs TIDAL's website in Electron with Widevine. They show it is technically possible, not that it is permitted.

## YouTube and YouTube Music (priority)

**Confirmed**
- We found no official YouTube Music API. The YouTube Data API covers videos, playlists and search. The IFrame Player covers playback.
- Default quota: 10,000 units a day, with `search.list` limited separately to **100 calls a day**. Creating a playlist costs 50 units. [Quota](https://developers.google.com/youtube/v3/determine_quota_cost) This is per API project, so all users of one shared key would share 100 searches.
- The player must be at least 200 by 200 px, with nothing in front of any part of it. [Minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality)
- No background player, no separating audio from video, no blocking ads or changing the player, no undocumented APIs, no replicating YouTube's core experience. [Developer policies](https://developers.google.com/youtube/terms/developer-policies)
- Playback may not continue when the window is closed or minimised, and users must not be able to mistake the app for YouTube. [Policy guide](https://developers.google.com/youtube/terms/developer-policies-guide)
- The player API exposes transport and volume but no audio stream. Owners can disallow embedding (errors 101 and 150). [IFrame reference](https://developers.google.com/youtube/iframe_api_reference)
- Tauri needs a workaround for player error 153 on Linux and macOS. [Issue](https://github.com/tauri-apps/tauri/issues/14422)

**Consequence:** a compliant YouTube Music experience contains a visible video player and stops when minimised. That is a poor music player. A close copy of the YouTube Music interface is also the kind of thing the policy warns about.

**Unofficial route:** [ytmusicapi](https://ytmusicapi.readthedocs.io/en/stable/) emulates the website's requests and covers search, library, playlists and timed lyrics. It states it is not supported or endorsed by Google. Using it conflicts with the ban on undocumented APIs, and it does not document playback.

**Unverified:** whether Premium removes ads in an embedded player inside a desktop web view.

## Spotify, official interface

- Development mode allows 5 authenticated users per app and requires the owner to have Premium. Extended quota is for organisations with at least 250,000 monthly users. (Reported by a [tracker](https://vorplabs.com/agent-tools/spotify-api-changes) that links Spotify's posts.)
- **Confirmed** [policy](https://developer.spotify.com/policy): no syncing recordings with visual media, no integration with another service's streams or content, no replacing Spotify's core experience, no AI agents.
- **Confirmed:** [Spotify Soloist](https://developer.spotify.com/blog/2026-08-13-introducing-spotify-soloist) is an official headless player for Linux, macOS and Windows with a local WebSocket API. Each user would create their own key, builds expire after 90 days, and we may not redistribute it. The policy above still applies.

## Apple Music, official interface

- MusicKit on the Web (labelled beta) supports streaming with a custom player. Developer tokens are signed with a private key. [MusicKit](https://developer.apple.com/musickit)
- A shared key cannot safely ship in an open-source app, so a token service or a key per user would be needed. This conflicts with the no-server goal.
- Developers asking whether MusicKit is supported inside a [desktop web view](https://developer.apple.com/forums/thread/864260) had no Apple answer on the copy we read.
- On Linux, [Sidra](https://github.com/wimpysworld/sidra) needs a special Electron build for Widevine.

## Deezer (future)

- New app registration is closed. Community reports say a Deezer community manager confirmed on 19 December 2026 that the developer portal and unauthenticated API will shut down in **January 2027**. [Report](https://github.com/murdos/musicbrainz-userscripts/issues/1195) We have not seen a formal announcement.
- Consequence: TAORUS uses Deezer's official web page instead. See [new providers](NEW_PROVIDERS.md).

## Local files and self-hosted servers (out of scope, kept for reference)

- Local files need no provider agreement and give the Rust engine raw audio, which makes the equaliser, visualizers and gapless playback possible.
- [Navidrome](https://www.navidrome.org/docs/developers/subsonic-api) implements the Subsonic API and Jellyfin has its own. Third-party clients are normal there.
- Limit: users need to own or host music. This does not replace streaming for people who only stream.

## Integrations

- **Last.fm:** scrobble tracks longer than 30 s after half the track or 4 minutes, whichever is first. Batches of up to 50, with an offline cache. [Scrobbling](https://www.last.fm/api/scrobbling) The API terms page could not be loaded and must be read before release.
- **Discord:** the MIT-licensed `discord-rich-presence` crate uses Discord's local IPC. The official Social SDK's [terms](https://support-dev.discord.com/hc/en-us/articles/30225844245271-Discord-Social-SDK-Terms) bar redistribution and sublicensing, which is awkward for open source.
- **System media sessions:** Windows offers an [official API](https://learn.microsoft.com/en-us/uwp/api/windows.media.control.globalsystemmediatransportcontrolssessionmanager) to read and control other apps' playback, and Linux has MPRIS. macOS 15.4 blocked direct use of its equivalent and only a [workaround](https://github.com/ungive/mediaremote-adapter) remains.

## Ways to handle streaming

**Updated 2026-12-27:** The owner chose to build an unofficial client. The current proposal is a form of route D that uses the official web players and avoids private keys. See [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md).

| Route | What the user gets | Cost |
|---|---|---|
| **A. Official APIs only** | TIDAL browsing with previews or its embed, YouTube with a visible player | Compliant only if TIDAL accepts the product. Weak as a music player |
| **B. Open sources first, official adapters alongside** (was recommended) | Full experience on local and self-hosted music, streaming within official limits, growing if TIDAL grants a tier | Streaming-only users wait |
| **C. Companion mode** | The official app plays, ours shows and controls it through system media sessions | No browsing or library. Metadata only. Artwork rights and TIDAL app support unverified |
| **D. Unofficial clients and private APIs** | Closest to the original wish | Conflicts with provider rules, risks users' accounts, breaks without warning. Not recommended |

If the services block the client, B and C are the fallbacks to reconsider.
