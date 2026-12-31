# TAORUS

An open-source desktop client for YouTube Music, TIDAL, Deezer, Spotify and Apple Music (the last three are newer and still being tested), built around how music looks and moves.

**TAORUS is unofficial.** YouTube, Google, TIDAL, Deezer, Spotify and Apple do not make, approve or support it. Using it may go against their terms, and they could limit or close an account. It does not block adverts, download music, or get around copy protection or robot checks.

Version 0.16.0.0. Every interface has records, CDs and cassettes that open and turn, playback, music videos, an editable queue, library, search, playlists, lyrics and colour themes. All five services were used with real accounts on Windows, though not every detail. See [what works today](docs/IMPLEMENTATION_STATUS.md). How interfaces are built is in [the profile architecture](docs/PROFILE_ARCHITECTURE.md).

## How it works

The official web player runs in a hidden window and plays the music. TAORUS shows its own interface and talks to that player through a small script. You sign in on the service's own page, and TAORUS never sees your password.

## Install on Linux

```sh
curl -fsSL https://github.com/Huzzama/TAORUS/releases/latest/download/install.sh | sh
```

Run it again to update. YouTube Music is the service that works there. Which others do not, and why: [TAORUS on Linux](docs/LINUX.md).

## Build

You need Rust 1.88 or newer, Node 22 or newer, and [Tauri's system packages](https://v2.tauri.app/start/prerequisites/).

```sh
npm install
npm run tauri dev      # run while developing
npm run tauri build    # make an installer
```

On Windows, keep build output outside OneDrive by setting `CARGO_TARGET_DIR`.

To work on the interface alone, with invented music, run `npm run dev` and open <http://localhost:5173>. Add `?provider=tidal`, `?welcome`, `?ad`, `?covers`, `?video`, `?switch`, `?down` or `?attention` to see other states. For records: `?format=vinyl` (or `cd`, `cassette`), `?finish=artwork`, `?same` for one album in order, `?odd` for things without album or cover, `?flat` to turn them off, `?facts` for invented stories, `?far` for covers that only the core can load.

## Test

```sh
cargo test -p taorus-core   # core rules, and regenerates shared/types
npm run check               # types, and the same version everywhere
npm test                    # page parsers and interface helpers
npm run test:profiles       # changes the interface in a real browser, needs Chrome or Edge
```

## Where things are

| Folder | What |
|---|---|
| `crates/core` | State, rules and types. Knows nothing about windows or websites |
| `src-tauri` | The desktop app: windows, settings on disk, messages |
| `bridge` | One adapter per service, running inside its official page |
| `ui/src/profiles` | Visual profiles, each a complete interface |
| `ui/src/kit` | Shared behaviour for profiles |
| `ui/src/media` | Records, CDs, cassettes, booklets and posters |
| `scripts` | Keeps the version number the same everywhere |
| `docs` | Product, design and technical documents |

## Versions

`VERSION` holds the version as `MAJOR.MINOR.PATCH.BUILD`. Major is for a new architecture or a breaking change, minor for substantial new functionality, patch for fixes and small improvements, build for internal test builds. When one number rises, the ones after it return to 0. A number is never used twice.

`node scripts/version.mjs set 0.3.2.0` changes it everywhere. Cargo and npm accept three numbers only, so there it reads `0.3.2+0`. [CHANGELOG.md](CHANGELOG.md) says what changed and why each number rose.

No licence has been chosen yet. Third-party credits are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
