# Profile component map

Which part belongs where, and why. Read from the code of 0.15.0.0 on 2026-12-31. The reasons behind the layers are in [PROFILE_ARCHITECTURE.md](PROFILE_ARCHITECTURE.md).

**How to decide for something new**

1. Would it be needed without any window? Core.
2. Does it depend on how one service works? Adapter.
3. Does it hold state or a rule, but no markup? Application layer (`lib/`).
4. Is it markup that at least two profiles want to look the same? Kit.
5. Otherwise it belongs to the profile. **When in doubt, here.**

The marks show the plan. Everything marked for steps 1 to 7 was done in 0.16.0.0. Open are: place in the page, Radio and collages.

Marks: **=** stays as it is. **÷** is divided. **→** moves. **+** new.

## 1. Core application functionality

No look, no knowledge of profiles.

| Part | File | Why here | |
|---|---|---|---|
| Session, active service, checks of requests | `crates/core/src/session.rs`, `policy` in `provider.rs` | One truth for the application | = |
| Shapes of songs, pages, albums, queue | `crates/core/src/model.rs`, `protocol.rs`, given to the interface in `shared/` | The common language of all services and profiles | = |
| Settings | `crates/core/src/settings.rs`, `src-tauri/src/storage.rs` | Must survive without an interface | + options, forgiving reading |
| Windows, hidden players, video place | `src-tauri/src/hub.rs`, `players.rs`, `stage.rs` | Operating system | = |
| Network, keys, research, photographs | `src-tauri/src/web.rs`, `research.rs`, `photos.rs` | Limits and secrets must not lie in the interface | = |
| Store: page, history, playback, queue, library, lyrics | `ui/src/lib/app.svelte.ts` | Every profile reads the same | = plus place in the page |
| Asking services in order | `lib/requests.ts`, `lib/sources.ts`, `lib/backend.ts` | Limits hold whatever is shown | = |
| Album, virtual album, words of a kind | `lib/album.ts`, `lib/virtual.ts`, `lib/format.ts` | Meaning, not look | = |
| Search field: typing, proposals, keys | `lib/searchbox.svelte.ts` | Already without markup. The model for the next two | = |
| Moving a row | `lib/reorder.svelte.ts` | The same | = |
| Page logic | `lib/pageview.svelte.ts` | Copied two to five times today | + |
| Rules of the controls | `lib/controls.ts` | Copied in ten places today | + |
| Options and loading of a profile | `lib/profile.svelte.ts` | One place for checks | + |

## 2. Shared visual infrastructure

Tools and offers. A profile may ignore every one of them, except where the last column says *must*.

| Part | File | Why shared | Editorial |
|---|---|---|---|
| Host: loads, replaces, catches a crash | `App.svelte` | Has to stand above all profiles | + *must* |
| Travelling elements | `lib/stage.ts` | Works between two profiles, so neither can own it | Marks at least `artwork` and `title` |
| Colour themes | `lib/theme.ts`, `kit/Themes.svelte` | One set of colours for the Defaults | Own colours |
| Colour of a cover | `lib/tone.svelte.ts`, `media/palette.ts` | Calculation, no look | Free to use |
| Reset, focus ring, small helpers | `base.css` | Accessibility | Applies |
| Symbols | `kit/Icon.svelte`, `kit/Mark.svelte` | One hand for all Defaults | May bring its own set |
| Slider, switch | `kit/Slider.svelte`, `Toggle.svelte` | Keyboard and screen reader are hard to get right | Use, or build with the same behaviour |
| Cover | `kit/Artwork.svelte` | Right size, replacement, collages | Use |
| Video | `kit/VideoStage.svelte`, `VideoTools.svelte` | Places a view of the operating system | *Must* use `VideoStage` |
| Page states: loading, sign in, error, empty | `kit/PageState.svelte` | No state may be forgotten | Use at first. Later its cases as data |
| Menus and dialogs | `kit/Menu.svelte`, `Dialogs.svelte` | What is offered depends on the service | Use, with own colours |
| Queue, lyrics, credits, album parts | `kit/Queue.svelte`, `Lyrics.svelte`, `Credits.svelte`, `Parts.svelte` | Function and look are mixed. Good for five similar interfaces | **Lyrics and queue: own ones are likely.** The data comes from `app` |
| Names that lead somewhere | `kit/Links.svelte`, `AlbumLink.svelte` | Small, no opinion | Use |
| Row buttons, saving | `kit/RowTools.svelte`, `SaveButton.svelte`, `Bars.svelte` | For rows as in the Defaults | Probably not |
| Library lists | `kit/LibraryTabs.svelte`, `SidePlaylists.svelte` | Used by two and four Defaults | Probably not |
| Artist pictures and concerts | `kit/ArtistBackdrop.svelte`, `ArtistName.svelte`, `Concerts.svelte`, `Moving.svelte`, data in `lib/artist.svelte.ts` | Loading and credit are shared | Data yes, look its own |
| Blurred ground | `kit/Wash.svelte`, `QualityPicker.svelte` | Ready to use | As needed |
| Settings, full screen, first start | `kit/Settings.svelte` with `Finishes`, `Research`, `ServiceCheck`; `kit/Fullscreen.svelte`, `Welcome.svelte` | A setting must look familiar and never be missing | Shared, with the profile's colours |

### Style names that the kit reads

A profile that uses the kit sets these on its shell. The others have a fallback.

| Purpose | Names |
|---|---|
| Words and signs | `--text`, `--muted`, `--accent` |
| Buttons | `--action`, `--on-action`, `--tools`, `--tools-on`, `--button-radius` |
| Grounds | `--hover`, `--selected`, `--raised` |
| Forms | `--art-radius`, `--row-radius`, `--shadow`, `--gutter` |
| Slider and lyrics | `--slider-height`, `--slider-fill`, `--lyrics-size` |

## 3. Profile-specific presentation

| Part | File | Why here |
|---|---|---|
| Root, navigation, player bar, portrait | `profiles/*/Shell.svelte` | This *is* the profile |
| Pages | `profiles/*/PageView.svelte` | Each interface arranges a page its own way. Only the logic in the script moves to `lib/pageview` |
| Search | `profiles/*/Search.svelte` | Field and list look different, behaviour is `lib/searchbox` |
| Large player | `profiles/tidal/NowPlaying`, `ytmusic/PlayerPage`, `deezer/Player`, `spotify/Player`, `apple/Player` | Different compositions |
| Special parts | `spotify/Library`, `spotify/Aside`, `deezer/Playing` | Exist in one interface only. A good example of how free a profile is |
| Style of records | `profiles/*/media.ts` | Beside `profile.ts`, which names it |
| Name, spring, small picture, options | `profiles/index.ts`, `lib/theme.ts` | → into `profile.ts` |
| Fonts | `main.ts` | → into the shell that uses them. Figtree stays, because messages and settings use it |

Looks alike and stays separate **on purpose**: the ten player bars and players, the page heads, the lists of songs. They share rules, not appearance.

## 4. Provider-specific functionality

| Part | File | Why here |
|---|---|---|
| Adapters | `bridge/src/tidal`, `youtube`, `spotify`, `apple`, `deezer` | Know one official page each |
| Times in a text | `bridge/src/chapters.ts` | For adapters, knows no service |
| Abilities, limits, library, what is only on the page | `crates/core/src/provider.rs` | A profile asks here instead of naming a service |
| Words for saving | `lib/format.ts` | The service's vocabulary |
| Lyrics from the open database | `lib/lrclib.ts` | A source like a service |
| Radio, collages | `profiles/apple/Shell.svelte`, `lib/app.svelte.ts` | → into `provider.rs` |

## 5. Physical media and enrichment

| Part | File | Shared because | |
|---|---|---|---|
| State of the album | `media/shelf.svelte.ts` | It survives every change of profile | = |
| Drawing surface | `media/theater.ts` | One camera, one loop | = and lets go of shapes |
| Vinyl, CD, cassette, poster, booklet | `media/objects/*` | Expensive to make, the same thing everywhere | = |
| Finishes and pressings | `media/finishes.ts`, `pressing.ts`, `design.ts` | An album keeps its design | = |
| Printed pages | `media/paint.ts` | Typeface comes from the profile | = |
| Stories, artists, photographs | `media/story.ts`, `who.ts`, `artist.ts`, `photos.ts`, `release.ts` | Research and its checks | = |
| Canvas and gestures | `media/AlbumObject.svelte`, `media/hands.ts` | For all | + |
| Buttons, notes | `media/ObjectTools.svelte`, `ObjectNotes.svelte` | For the Defaults, an offer to others | + |
| The three together | `media/PhysicalMedia.svelte` | The Defaults and the full screen | ÷ |

## Future profiles

| | Takes from the kit | Builds itself | Watch out for |
|---|---|---|---|
| Editorial | Menus, dialogs, settings, slider, cover, video | Shell, pages, player, lyrics, queue | Long titles in large type. The video cannot be masked |
| Y2K Chrome | The same | Also symbols, slider and buttons | Metal and light effects need a limit for slow computers |
| Liquid Glass | The same | Grounds of menus and dialogs | Blur over moving content is expensive. The video lies above any glass |
| Experimental | `VideoStage`, dialogs | Everything else, perhaps one 3D room | One drawing surface at a time. Would need `Theater` to share its room, which is not planned yet |

This table is a check of the architecture, not a plan for these profiles.
