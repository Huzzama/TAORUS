# Integration options for a third-party client

Checked 2026-12-27 by reading public source code and project pages. We did not run any of these apps. Statements marked *inference* are our reading of the code. This is a technical assessment, not legal advice.

**Every unofficial option here is unsupported by TIDAL and Google. Any of them can stop working without notice.**

## Summary and recommendation

| Provider | Recommended | Why |
|---|---|---|
| YouTube Music | **Y2: official web player hidden, our own interface** | An existing Tauri 2 app already does this on Windows |
| TIDAL | **T2: the same method**, with a small helper process on Linux if DRM requires it | Full subscription playback without borrowing TIDAL's own app keys |

Both use one technique, so TAORUS has one integration model. Tauri 2 and Rust stay the preferred direction, to be validated by the tests at the end.

## Case study: SONE (TIDAL)

Source: [lullabyX/sone](https://github.com/lullabyX/sone), the active original of the copy you linked. GPL-3.0-only. Linux only. About 54,000 lines of Rust and 115,000 of TypeScript, tests included.

**How it is built**
- Tauri 2 with a React 19, Jotai and Tailwind interface.
- Rust owns the TIDAL client, playback, cache, system integration and an MCP server. The interface calls about 200 commands and listens for events.
- GStreamer decodes. An optional direct ALSA path gives bit-perfect output.

**How it reaches TIDAL**
- It calls the internal `api.tidal.com` v1 and v2 endpoints as well as the public `openapi.tidal.com`.
- Builds include embedded client credentials. Browser sign-in uses TIDAL's Android login address with `appMode=android`, so it appears to present itself as TIDAL's Android app (*inference*).
- For playback it requests the full track, gets an address or a DASH manifest, and hands it to GStreamer. That function contains no DRM handling.
- Users can enter their own client credentials instead.

**What to learn from it**
- Tauri 2 can carry a large, polished music client on Linux.
- Audio in Rust is independent of the interface, which enables gapless, bit-perfect and exact sample rates.
- It pauses all requests when TIDAL answers "too many requests", and mirrors state for media keys, tray and MCP.
- **WebKitGTK is real work.** The AppImage ships a patched build, there is a GPU/CPU switch that reverts itself if the window goes blank, and a WebKit setting is changed so fast monitors are not held near 60 fps.

**What not to take:** the embedded credentials. Also, copying GPL code would require TAORUS to use a compatible licence. Studying the design does not.

## Case study: YouTube Music Desktop

Two projects share this idea.

| | [Pear Desktop](https://github.com/pear-devs/pear-desktop) (the `th-ch/youtube-music` you linked) | [YTMDesktop](https://github.com/ytmdesktop/ytmdesktop) |
|---|---|---|
| Licence | MIT | GPL-3.0-only |
| Stack | Electron, TypeScript, plugins | Electron, Vue, local companion server |
| Loads | The YouTube Music website | The YouTube Music website |
| Reads state from | Page elements, player object, page events | The page's internal state store and player controller, captured as the page starts |
| Extends | About 40 plugins injected into the page | Integrations and a local API |

**How it works**
- The website provides catalogue, library, sign-in and audio. The app adds scripts and styles to it.
- Pear Desktop connects the page's media element to Web Audio. Its equaliser and visualizer plugins use that. This shows YouTube Music audio can be processed in the page.
- Google sign-in in an embedded browser is delicate. Pear has an optional browser-identity override for it.

**What to learn from it**
- Reading the page's internal state is richer than reading its HTML, but breaks when Google changes its code.
- A plugin boundary keeps features separate. A local API lets other tools connect.
- Since version 3.12, ad blocking has been moved into another plugin that is off by default, and two bypass features were removed. [Users linked this to legal concerns](https://github.com/pear-devs/pear-desktop/issues/4531); the maintainer would not confirm it.

**Its limit for us:** the interface is still Google's page. It can be restyled, but it cannot become a different application. That is the wrapper you do not want.

## The closest precedent: YTM Listen

[YTM Listen](https://github.com/evoziosk/ytm) (MIT, Tauri 2, Rust, Svelte 5) loads the real YouTube Music site in a **hidden** window and draws its own interface.

- A small script inside the hidden page passes commands and state to Rust. Fragile page selectors are kept in one file.
- Sign-in happens in a separate window on Google's page, sharing the hidden player's session.
- Its notes report working search, playback and seeking on Windows, with seeks confirmed in about 30 ms. macOS and Linux are configured but not verified.
- Its disclaimer is a good model: no downloads, ad removal, decryption or cookie copying, and no claim of compliance with the service's terms.

## Comparison

| | SONE | Pear / YTMDesktop | YTM Listen | TAORUS (proposed) |
|---|---|---|---|---|
| Own interface | Yes | No | Yes | Yes |
| Audio engine | Its own | Website | Website, hidden | Website, hidden |
| Shell | Tauri 2 | Electron | Tauri 2 | Tauri 2 preferred |
| Uses undocumented interfaces | Yes | Yes | Yes | Yes |
| Radically different profiles | Possible, not a goal | No | Possible, not a goal | The purpose |

## Options for TIDAL

| | T1. Official API and SDK | **T2. Hidden web player** | T3. Internal API, own engine (SONE) | T4. Website wrapper |
|---|---|---|---|---|
| 1. How it works | Registered key, public API, official player module | TIDAL's web app runs hidden, our interface controls it | App calls TIDAL's private endpoints and plays the stream | TIDAL's site in a window (tidal-hifi) |
| 2. Enables | Search, library, playlists, lyrics and credits endpoints | Full playback, library, search, playlists, whatever the web app has | All of that plus lossless control, gapless, equaliser, visualizer | Same as the website |
| 3. Limits | 30-second previews at the standard tier | Quality limited by the browser engine. Equaliser and visualizer doubtful with DRM | Needs credentials that serve full tracks. Ours would not | Not our interface |
| 4. Undocumented? | No | Partly: page structure and page state | Yes, fully | Partly |
| 5. Linux / Windows / macOS | Expected on all, untested | Linux: needs a Widevine-capable engine. Windows: likely. macOS: unknown | Linux shown by SONE. Others feasible | All three, with a special Electron build |
| 6. Breakage | Low | Medium to high: site updates | High: keys or endpoints can be withdrawn at once | Medium |
| 7. Terms, licence, DRM, account | Terms restrict this kind of product | Unsupported. DRM stays intact. Account risk | Unsupported. Appears as TIDAL's own app. Highest account and takedown risk | Unsupported. DRM stays intact |

**Why T2 and not T3.** T3 is technically the best fit, and it is why SONE has such good audio. But it depends on credentials that were not issued to the project. If TIDAL withdraws them, every user loses playback at once, and the project is the one impersonating an official app. I recommend against it and will not build TAORUS on another app's keys. If TIDAL ever grants TAORUS its own full-playback key, the same Rust engine design becomes available legitimately.

## Options for YouTube Music

| | Y1. Official API and IFrame player | **Y2. Hidden web player** | Y3. Internal API, own engine | Y4. Website wrapper |
|---|---|---|---|---|
| 1. How it works | YouTube Data API plus visible embedded player | YouTube Music runs hidden, our interface controls it | App calls YouTube's internal API and extracts streams (refryt, Bragi, YTubic) | The site in a window (Pear, YTMDesktop) |
| 2. Enables | YouTube search and playlists, video playback | Full catalogue, library, playlists, radio, Premium benefits. Equaliser and visualizer likely | All of that plus full audio control | Same as the website plus plugins |
| 3. Limits | No YouTube Music library. 100 searches a day per project. Player must be visible | Ads play for free accounts. One stream at a time | Must satisfy YouTube's proof-of-origin checks | Not our interface |
| 4. Undocumented? | No | Partly: page structure and internal requests | Yes, fully | Partly |
| 5. Linux / Windows / macOS | All three, with a workaround in Tauri | Windows shown by YTM Listen. Linux and macOS to test | All three | All three |
| 6. Breakage | Low | Medium to high: site updates | High: YouTube changes stream access often (*inference*) | Medium |
| 7. Terms, licence, DRM, account | Allowed within strict rules | Outside YouTube's terms. Account risk | Outside the terms. Higher account and takedown risk | Outside the terms |

**Why not Y3.** Playing extracted streams means working around YouTube's bot checks and separating audio from Google's player. That is the line where projects most plausibly attract legal attention.

## What TAORUS will not include

- Keys taken from official apps.
- Anything that defeats DRM or bot checks.
- Ad blocking, downloading or stream recording.
- Reading cookies from the user's other browsers.

## Risks that apply to T2 and Y2

| Risk | Detail | Response |
|---|---|---|
| Terms | [YouTube's terms](https://www.youtube.com/static?gl=GB&template=terms) bar automated access and interfering with the service. The copies of [TIDAL's user terms](https://tidal.com/terms/row/06-2026) we checked had no clause naming third-party clients, but the licence is limited and revocable | Say so plainly in the app and README |
| Accounts | Either service can suspend an account. We found no reports of mass bans, but the search was short | Warning before sign-in. Develop with secondary accounts |
| Breakage | A site update can stop playback overnight | Small bridge, selectors in one file, daily check, quick updates |
| Sign-in | Google may refuse embedded sign-in | Test early. No workaround that weakens security |
| Background limits | Engines may slow hidden pages | One-hour playback test |
| Memory | A hidden website costs more than a native engine | Measure. One provider loaded at a time |
| Trademark | "TIDAL" and "YouTube Music" belong to others | Own name and icon, "not affiliated" notice, neutral profile names |

## What is technically achievable

| Feature | YouTube Music (Y2) | TIDAL (T2) |
|---|---|---|
| Full playback in our interface | Shown on Windows | Expected where DRM works |
| Search, library, playlists | Shown (YTM Listen) | Expected, adapter to be written |
| Queue | The player's own, edited through its page (confirmed live) | Same, tested on a stand-in page |
| Gapless | Hard: each track is loaded separately | Hard |
| Synced lyrics | Not from the website. LRCLIB, on by default (confirmed live) | From the service, LRCLIB when it has none |
| Credits | Limited | Expected |
| Vinyl, artwork transitions, 3D profiles | Yes | Yes |
| Equaliser, visualizer | Likely (Pear does it) | Unknown because of DRM |
| Lossless / hi-res | Not offered by the service | tidal-hifi documents it with extra system setup |
| Media keys, Last.fm, Discord, statistics | Yes | Yes |

TIDAL's Developer Terms restrict changing artwork and syncing visuals. They govern its developer tools, which T2 does not use, so by our reading they would not apply as a contract. Copyright and trademark law still do.

## Desktop shell

Tauri 2 remains preferred.

| | Tauri 2 view | YouTube Music | TIDAL |
|---|---|---|---|
| Windows | WebView2 | Shown | [One report](https://github.com/poli0981/OmniDeck/issues/2) finds Widevine files in the runtime. Playback unproven |
| macOS | WKWebView | To test | Unknown |
| Linux | WebKitGTK | To test | Unlikely: the known web-based client uses a special Electron build for Widevine |

If TIDAL fails in WebKitGTK, these are the choices, in order of preference:

1. **Tauri 2 plus a hidden castLabs Electron helper**, only for TIDAL on Linux. Keeps our direction. Adds download size and a second runtime.
2. **Electron with the Rust core as its engine**, everywhere. One browser engine and more predictable graphics. Gives up Tauri.
3. **TIDAL on Windows first**, Linux later. Conflicts with the Linux-first goal.

## Tests that settle this

1. Hidden YouTube Music player in Tauri 2 on Windows, then Linux: sign in, play, seek, change track, run for an hour.
2. Hidden TIDAL player in Tauri 2 on Windows: does DRM playback start, and at what quality?
3. The same on Linux in WebKitGTK, then in the Electron helper.
4. Can each player's audio feed a visualizer?
5. While music plays, does a 3D scene hold 60 fps in WebKitGTK on real hardware?

Small throwaway experiments are enough. They are not the application.

## Test results

The throwaway app is in [spikes/hidden-player](../spikes/hidden-player/README.md).

### Linux container, 2026-12-27

Ubuntu 24.04, WebKitGTK 2.52.6, Tauri 2.13, virtual display, no GPU, no real sound card, not signed in. This is not a substitute for a real Linux desktop.

| Check | YouTube Music | TIDAL |
|---|---|---|
| Official site loads in a hidden window and reports to our window | Works | Home page only |
| Playback continues while hidden | Works, ads included | Not tested, needs sign-in |
| Play, pause and next from our window | Works | Not tested |
| Seek | Works within the first minute of a song. Beyond it YouTube sends nothing, also in Google Chrome on its own site | Not tested |
| Audio readable for a visualizer | Works (non-zero signal) | Not tested |
| Widevine, PlayReady or FairPlay available | No | No |

What this suggests:

- The freeze comes from YouTube limiting what it sends to this environment, not from WebKitGTK as we first guessed. Details in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md#the-one-minute-limit).
- TIDAL playback that needs DRM cannot work in this WebKitGTK build. If signed-in TIDAL playback needs it, the Electron helper is required on Linux. Other distributions' builds were not checked.

### How the adapters get their data

- **YouTube Music:** TAORUS calls the page's own data client, the object its interface uses. Sign-in is handled by the page, so TAORUS never reads a cookie or token.
- **TIDAL:** TAORUS opens pages inside the official player and reads the catalogue data that page loads for itself. It keeps answers only from a list of catalogue addresses, never those about sign-in, the account or playback. For suggestions it types into the page's own search box. It sends no requests of its own. Changes, such as a favourite, are started through the page's own actions, found in its Redux store. The approach follows tidal-hifi, and the action names were compared with TidaLuna.
- **Library and playlist calls on YouTube Music** use endpoint names documented by ytmusicapi. They run through the page's own client, with the page's own sign-in.
- Both depend on undocumented page internals and can break with any site update.

### Windows, 2026-12-27

First run of the throwaway test, about two and a half minutes. Windows 11 Home 26H2, WebView2 159.

- YouTube Music started playing an advert, and pause worked from our window. No song was reached.
- TIDAL's page loaded. In a later run, two 30-second tracks played, probably signed-out previews. Pause and next worked from our window, and sound continued while hidden for about 3 seconds. No DRM use was detected, but the DRM check was not run and full tracks were not reached.
- WebView2 refuses to start when windows that share a data folder use different browser arguments (error 0x8007139F). TAORUS therefore sets none.
