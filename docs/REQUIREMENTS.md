# Requirements

Priority: **P0** first milestone, **P1** next, **P2** later, **P3** exploratory.
Feasibility is for the proposed method: official web players hidden behind our own interface, options T2 and Y2 in [INTEGRATION_OPTIONS.md](INTEGRATION_OPTIONS.md). **Shown** means another client does it this way, **Expected** means no known obstacle, **Test** means genuinely uncertain. None of it is officially supported.

What has actually been seen working is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## Functional

| ID | Requirement | Priority | TIDAL | YouTube Music |
|---|---|---|---|---|
| F1 | Connect provider accounts independently, sign in on the official page | P0 | Expected | Shown, Google may refuse embedded sign-in |
| F2 | Search the provider's catalogue | P0 | Expected | Shown |
| F3 | Full playback in our interface | P0 | Test: DRM, above all on Linux | Shown on Windows, test elsewhere |
| F4 | Queue, shuffle, repeat, seek, volume | P0 | Expected | Shown |
| F5 | Library and playlists, read | P0 | Expected | Shown |
| F6 | Library and playlists, write | P1 | Expected | Expected |
| F7 | Interface adapts to provider capabilities | P0 | Ours | Ours |
| F8 | Metadata and credits | P1 | Expected | Limited credits |
| F9 | Synchronised lyrics | P1 | Where provided | Where provided |
| F10 | System media keys and now-playing | P0 | Expected | Expected |
| F11 | Customisable playback bar | P1 | Ours | Ours |
| F12 | Vinyl, CD and cassette views | P1 | Ours | Ours |
| F13 | Procedural vinyl from artwork | P1 | Ours | Ours |
| F14 | Equaliser | P2 | Test: DRM may block audio access | Expected |
| F15 | Audio-reactive visualizer | P2 | Test: DRM may block audio access | Expected |
| F16 | Last.fm scrobbling | P1 | Expected | Expected |
| F17 | Discord Rich Presence | P2 | Expected | Expected |
| F18 | Local listening statistics | P2 | Expected | Expected |
| F19 | MCP / AI-agent control | P3 | Expected | Expected |
| F20 | Profile switching with shared elements | P1 | Ours | Ours |
| F21 | Portrait and landscape compositions | P0 | Ours | Ours |
| F22 | Lossless output | P2 | Test: limited by the browser engine | Not offered |
| F23 | Clear notice before sign-in that the client is unofficial, with the account risk | P0 | Ours | Ours |

## Non-functional (proposed targets, to be validated by the rendering spike)

| ID | Target |
|---|---|
| N1 | Transitions hold 60 fps on integrated graphics at 1080p, with a reduced-effects tier below that |
| N2 | Audio never drops out because of rendering. Official players run in the web view, so effects must yield to playback |
| N3 | Input response within 100 ms, including during a transition. Transitions can be interrupted |
| N4 | Cold start to a usable window under 2 s on a mid-range laptop |
| N5 | Under 1% GPU use when idle, hidden or paused |
| N6 | Every profile works by keyboard, has visible focus, meets WCAG AA text contrast and supports reduced motion |
| N7 | Tokens live in the operating system's credential store, never in plain files or logs |
| N8 | With no network the app opens and explains clearly what is unavailable |
| N9 | Caches are bounded, and per-provider retention rules are enforced in code |

## Platforms

Linux first (Wayland and X11; NVIDIA, AMD and Intel), then Windows and macOS. The current machine is Windows, so Linux testing needs a real Linux install. A virtual machine will not represent GPU behaviour.
