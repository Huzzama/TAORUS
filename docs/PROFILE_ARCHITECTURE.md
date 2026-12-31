# Profile architecture

The main reference for the profile system of TAORUS. Written on 2026-12-31 for version 0.15.0.0, built in 0.16.0.0.

A **profile** is a complete interface: layout, navigation, type, colours, motion, player. All profiles stand on the same application. Companions: [which part belongs where](PROFILE_COMPONENT_MAP.md) and [how we get there](PROFILE_MIGRATION_PLAN.md).

**State of this document.** Sections 1 and 2 describe **0.15.0.0**, before the change, and explain why it was made. Sections 3 to 9 describe the system as it is **since 0.16.0.0**, except where it says "not built". What was done in each step is in [CHANGES_0.16.0.0.md](CHANGES_0.16.0.0.md).

| Built in 0.16.0.0 | Not built |
|---|---|
| L1, L2, L3, L4, L5, L6, L7, L10, L12, L13 | L8: place in the page and typed text. L9: the kit's style names are still listed nowhere but in the kit. L11: Radio and collages. A window for options, which comes with Editorial |

## The short version

- **The separation we want is mostly there.** Profiles read one store and call its actions. They do not contain playback or service code. Music, queue, page and record survive a change of profile. We keep this and do not rewrite it.
- **Four faults must be repaired before Editorial**, because a bold new interface makes each of them more likely to hurt:
  1. A profile that crashes leaves an **empty window**, also after a restart.
  2. One value that TAORUS does not know in the settings file **resets every setting**, and an older version **deletes** what a newer one saved.
  3. Every opened player with a 3D object **leaves memory behind**, and so does every change of profile while it is open.
  4. A profile has nowhere to keep its own options, except two colours.
- **Editorial also needs three things**: a profile as one self-contained folder, the 3D object without its toolbar, and the shared page logic outside the page's markup.

## 1. How it works today

```
 official web player (hidden) -> adapter -> Rust core -> app store -> one profile -> window
                                            settings                  (Shell.svelte)
```

| Question | Answer | File |
|---|---|---|
| How is a profile defined? | An object with id, name, home service, `Shell`, spring, settings layout and style of physical media | `ui/src/profiles/index.ts` |
| How is it registered? | By hand in the list `PROFILES` in the same file. All five shells are imported at start | same |
| How is it chosen? | `settings.profile` is an id, or `auto`, which takes the profile whose `home` is the active service. An unknown id also falls back to that | `profileFor()` |
| How is it loaded and switched? | `App.svelte` compares the wanted with the shown one, and `restage()` replaces the whole shell in one step. Elements marked `data-stage` spring from their old place to the new one | `ui/src/App.svelte`, `ui/src/lib/stage.ts` |
| Where is the choice stored? | `settings.json`, written by the Rust core, first beside the file and then swapped | `crates/core/src/settings.rs`, `src-tauri/src/storage.rs` |
| Where are own preferences stored? | Two colours for each profile in `settings.themes`. Three more switches of Deezer Default and Spotify Default lie in the web view's own storage | `ui/src/lib/theme.ts`, both `Shell.svelte` |
| What does a profile get? | The store `app`, the record's state `shelf`, helpers in `lib`, parts in `kit` | `ui/src/lib/app.svelte.ts` |
| How do services reach it? | Not directly. A profile asks `app.offers('lyrics')` and gets pages, songs and capabilities in one common form | `ui/src/lib/backend.ts` |

**Can profiles be really different today?** Yes. A profile owns everything between the window's edges: `apple` floats its player over the page, `spotify` has three columns, `ytmusic` puts the player in a page of its own. Nothing forces a common grid. The limits are in the details, not in the idea.

### What lies above every profile

`App.svelte` itself draws the full-screen view, the settings, the first-start page, messages and the measuring bar. They look the same or nearly the same in every profile.

## 2. Limits and debt

Ordered by how much they matter for Editorial. "Tested" means that we made it happen.

| # | Finding | Evidence | Weight |
|---|---|---|---|
| L1 | **A crash in a profile is final.** The window is empty. Choosing another interface does not help, because the switch itself no longer works. The broken one is saved, so a restart is empty too. Music goes on, but nothing can be clicked | Tested with a profile that fails on purpose | High |
| L2 | **Settings are all or nothing.** One value of a wrong kind, or an unknown name in a list, and *all* settings go back to the start: service, profile, notice, everything. Unknown fields are dropped at the next save. Several versions of TAORUS share this file, so opening an older one can cause both | Tested in the core | High |
| L3 | **Views with a 3D object are never freed.** Opening and closing the player eight times: 3,789 to 8,397 page elements. Fifteen changes of profile with the player open: 15,469 to 54,025, and 11 MB more | Tested. Cause found, see below | High |
| L4 | **No place for a profile's options.** `movingCovers` and `backdrop` belong to one interface each but are global settings. Folding of side columns is in the web view's storage | Read | High |
| L5 | **A profile is spread over five places**: its folder, `profiles/index.ts`, `theme.ts` (its small picture), the type `'tabs' \| 'rail' \| …` and rules in `Settings.svelte`, fonts in `main.ts` | Read | Medium |
| L6 | **The 3D object and its toolbar are one part.** `PhysicalMedia.svelte` holds the canvas, the gestures, the buttons and the notes. A profile can choose the resting position, the needle and the typeface, but not leave out or move the buttons | Read | Medium, high for Editorial |
| L7 | **Page logic is copied.** "Is this page's music playing", "start this list", "leads to this filter", searching in a list: 57 longer lines are identical in two to five profiles. A correction has to be made up to five times | Counted | Medium |
| L8 | **Changing the profile loses the place in the page.** The page scrolls to its top. Text typed but not sent and side panels go too | Tested | Medium |
| L9 | **The shared parts' style names are an unwritten contract.** The kit reads 69 names such as `--muted`, some of them only its own. Which ones a profile must set is written nowhere. Most have a fallback | Counted | Medium |
| L10 | **Two settings saved at the same moment can undo each other**, because the interface always sends the whole file. The volume it sends can be an old one | Read, not reproduced | Medium |
| L11 | **A few rules about services live in the interface**: Radio only for Apple Music, playlist collages only for TIDAL | Read | Low |
| L12 | **No automated test changes a profile.** The checks were scripts outside the project | Read | Medium |
| L13 | `ARCHITECTURE.md` described a manifest with slots and compositions that was never built | Read | Low, corrected now |

**The cause of L3.** three.js, the library that draws the objects, notes for every shape which drawing surface uses it. TAORUS keeps shapes such as the plane and the disc for reuse, which is right. But when a view closed, the shapes were not told, so they kept the old surface, and with it the whole old page. Telling them is two lines.

### What is not a problem

- **Inactive profiles do no work.** Only one shell exists at a time. Without the 3D object, 25 switches left the same number of elements (3,993) and listeners (93) as before.
- **The size of the code is small.** All five interfaces together are part of a 484 kB file. Loading only one saves roughly 130 kB of script and 100 kB of style. That is pleasant, and **not** the reason for section 5.
- **Playback has no knowledge of profiles**, and `crates/core` contains none.

## 3. The architecture

Four layers. Each knows only the one below.

```
 4  Profile        layout, navigation, type, colour, motion, player      profiles/<id>/
 3  Shared visuals parts that a profile MAY use                          kit/, media/
 2  Application    state, actions, view logic without any look           lib/
 1  Core, adapters playback, services, settings, network, keys           crates/, src-tauri/, bridge/
```

**Why not a new framework, slots or a layout language?** We planned one in 2026-12. Building five interfaces showed that it is not needed: a Svelte component is already the freest layout description there is. Fixed slots would push Editorial towards the shape of the others, which is the opposite of the goal.

### 3.1 What a profile must and must not do

A profile **may**: arrange everything, leave out what it does not want, build its own versions of any visual part, bring fonts, textures and effects, define its own options.

A profile **must**:

1. Get data only from layer 2, and act only through its actions.
2. Keep playing, pausing and the way to the settings reachable at all times.
3. Show a function only if `app.offers()` says that the service has it.
4. Work in landscape and portrait, with a keyboard, and with "Reduce motion".
5. End everything it starts when it is closed: timers, observers, drawing loops.
6. Show unusual music correctly: songs without an album, virtual albums, videos, adverts, previews.

A profile **must not**: talk to a service or the network, ask which service is active in order to decide a function, write settings outside its own options.

### 3.2 Shared function is not shared appearance

| | Rule |
|---|---|
| **Function** (what a button does, when it is off, what it is called for a screen reader) | Shared. One place |
| **Appearance** (where it is, how it looks, whether it is a button at all) | The profile's |
| **A part of the kit** | An offer. Editorial can use the kit's queue on the first day and replace it later |

A part moves into the kit only when two profiles really want the same look. It is not enough that both have a queue.

## 4. A profile as one folder

```
profiles/editorial/
  profile.ts        who it is: name, motion, media style, options, small picture
  Shell.svelte      its root
  ...               whatever it wants
```

```ts
// profile.ts, small, always loaded, because the settings show it
export default {
  id: 'editorial',
  name: 'Editorial',
  home: null,                               // no service of its own: chosen by hand
  load: () => import('./Shell.svelte'),     // the interface itself, only when it is needed
  motion: { stiffness: 170, damping: 26 },
  settings: 'tabs',                         // which of the shared window's five layouts it uses
  media: MEDIA,                             // how records are shown here, from media.ts beside it
  preview: ['#f4f1ea', ...],                // its small picture in the settings
  colours: 'own',                           // or 'theme': follows the shared colour themes
  options: [ ... ],                         // section 7
} satisfies Profile;
```

`profiles/index.ts` stays a hand-written list with one line for each. Fonts are imported inside the shell, so they come with it. The five Defaults get such a file too. Their look does not change.

## 5. Loading, switching and ending

```
chosen ─> load the code ─> replace the shell ─> shared elements travel ─> ready
              │ fails           │ crashes
              └────────────────┴──> the service's Default, with a message
```

1. **Load.** The old interface stays usable until the new one has arrived. A later choice wins over an earlier one.
2. **Replace.** As today, in one step. There are never two living interfaces, so nothing is drawn twice and no second video or 3D surface appears.
3. **Travel.** `restage()` as today: transforms only. Buttons work from the first moment.
4. **A safety net** around the shell (`<svelte:boundary>`). If a profile fails, TAORUS goes to the Default of the service, says so, and **does not start with the broken one again**. The music does not notice.

A profile has **no** life cycle of its own with `pause`, `sleep` or `resume`. Svelte already creates and ends components, and an interface that is not shown does not exist. We add such steps only if a real need appears.

### What survives a change

| | Today | Proposal |
|---|---|---|
| Music, position, queue, service, account | Yes, tested | The same |
| Page, history, large player, open panel (queue, lyrics) | Yes, tested | The same |
| Record: opened, turned, page of the booklet | Yes, tested | The same |
| Place in the page, text in the search field | **No** | **Not built.** Yes: the store remembers both with the page's entry in the history. This also helps "Back" |
| A profile's own side panels | No | No. The next profile may not have them |

**Ongoing activity.** A dragged slider, an open menu and a running animation end with their interface. Requests to a service belong to the store and go on. The video is a view of the operating system, and the new interface tells it its new place.

**A transition with both interfaces at once** ("the page dissolves into the other") is not part of this. It would mean two living interfaces or snapshots. The browser has a function for snapshots, but the video and Linux need a test first. It is listed under open decisions.

## 6. The application layer

The store `app` stays as it is: about 640 lines, tested by use, one source. Splitting it into many services would cost weeks and give Editorial nothing. We take out only what profiles copy today:

| New module | Holds | Replaces |
|---|---|---|
| `lib/pages.ts`, `lib/pageview.svelte.ts` | For the page that is open: first list, does it play, start or shuffle it, best search match, filter that a section leads to, search in the list, title | About ten functions, copied two to five times |
| `lib/controls.ts` | For each control: what it does, when it is off, pressed or not, its spoken name | Rules in ten player bars and players |
| `lib/profile.svelte.ts` | Options of the profile that is shown, and its loading | New |

Both first ones contain **no markup and no style**. Editorial uses them from its first day. Spotify Default uses both since 0.16.0.0. The other Defaults may move to them one at a time, or stay.

## 7. Options and where they are kept

A profile lists its options as data. No source code has to be changed to use them, and the settings can draw them without knowing the profile.

```ts
options: [
  { id: 'paper', kind: 'colour', label: 'Paper', value: '#f4f1ea' },
  { id: 'type', kind: 'choice', label: 'Typeface', value: 'serif', from: [['serif', 'Serif'], ['grotesque', 'Grotesque']] },
  { id: 'motion', kind: 'range', label: 'Page movement', value: 1, min: 0, max: 1, step: 0.1 },
  { id: 'margins', kind: 'switch', label: 'Wide margins', value: true },
]
```

Four kinds are enough for colour, type, motion, layout, appearance and effects. The names above are **examples**, not the design of Editorial.

**Stored** in `settings.json`, apart from everything global:

```json
"profile": "editorial",
"profiles": {
  "editorial": {
    "version": 1,
    "now": { "type": "grotesque" },
    "saved": [ { "name": "Night", "values": { "paper": "#101010" } } ]
  }
}
```

| Question | Rule |
|---|---|
| Which values are kept? | Only those that differ from the default. A better default then reaches everybody who never changed it |
| Who checks them? | The core checks form and size: short names, at most 64 values, 20 saved sets, only text, numbers and yes or no. The profile's list checks the meaning. A value that does not fit is replaced by the default when read, and **not deleted** |
| How do they change with a new version? | A profile can bring one small function that turns options of `version` 1 into 2 |
| How do they reach the look? | As `mine.values` from `lib/profile.svelte.ts`, and as style names (`--opt-paper`) |
| Reset | Every option of this profile gets its own value back. Nothing else changes |
| What stays global? | Service, volume, quality, notice, reduce motion, lyrics, research, photographs, which physical format. These describe the music or the person, not one interface |
| What about today's colour themes? | They stay in `themes`, unchanged. A profile says whether it takes part. "Reduce motion" always wins over a profile's motion |

`movingCovers`, `backdrop` and the folded columns can move into their profiles later. They are read from the old place until then.

### A settings file that forgives

1. **Each setting is read alone.** One that cannot be read gets its default. The others stay.
2. **What this version does not know is kept** and written back.
3. **If the whole file is damaged**, it is kept as `settings.damaged.json`, and TAORUS starts from `settings.backup.json`, a copy of the last good one.
4. **The interface sends only what changed**, and the core puts it into its own newest state. This ends L10.

Older versions that are already on the computer cannot learn this. After using options in a new version, opening 0.15 or older and saving there still removes the options. Everything else stays.

## 8. Services

A profile gets the same shapes from every service, and the service says what it can do. We tested **every one of the five services in every one of the five interfaces**, in seven views each: 175 views, no error, with sample data. The same 175 views ran without error on the trial copy of section 5.

| | How a profile handles it |
|---|---|
| TIDAL, YouTube Music, Spotify, Apple Music, Deezer | `app.offers(feature)`, `provider.info.library`, never the service's name |
| Album or single | `albumView(page)`. A line that the service did not give is absent |
| Song without an album | `album` is empty. The page and booklet leave the part out |
| Long video, virtual album | `app.part`, `app.virtual`, `app.opens()`. Must be called "Virtual Album". No shuffle, no photobook |
| Music video | `VideoStage` marks a rectangle. The picture is a view **above** the page: nothing can lie over it, and it cannot be rounded, tilted or masked. **Editorial has to plan for this** |
| Lyrics | `app.lyrics(item)`, with or without times, sometimes for each word |
| Artist pictures and concerts | `ArtistExtras`. Only if the listener switched it on |
| Adverts, previews, sign-in, errors | `playback.advert`, `playback.preview`, `PageState`. Every profile must show them |

**Not built:** the two rules of L11 become facts of the service (`ProviderInfo`): "has a page Radio", "covers for playlists are put together by the app". Then no profile names a service. Words such as "Add to Liked Songs" stay keyed by service in `lib/format.ts`: they are the service's vocabulary, not a function.

## 9. Physical media

The record is one state for the whole application (`media/shelf.svelte.ts`): which album, which format, open or closed, which page. Its shapes, finishes, prints, photobook, booklet and stories are the same in every profile and stay shared.

The part is divided without changing how it looks:

```
PhysicalMedia.svelte   (stays, for the Defaults)
 ├─ AlbumObject.svelte   the canvas, gestures, falling back to the flat cover
 ├─ ObjectTools.svelte   the buttons under it
 └─ ObjectNotes.svelte   sources, offers, messages
```

- Editorial can take only `AlbumObject` and give the actions (`shelf.open()`, `shelf.turn()`, `shelf.extra('booklet')`) its own form.
- **Rule for whoever does that:** every action must also be reachable without the mouse, and the notes with sources and licences must be shown somewhere. They are an obligation towards the authors, not a decoration.
- `MediaStyle` grows only when a profile needs it. Light and camera are the likely first two.
- One drawing surface at a time, as today. It is ended with its view, now completely (L3).

## 10. Performance

No general optimisation. Only these rules:

| Rule | State |
|---|---|
| One living interface | Already so |
| A profile's code, style and fonts come when it is chosen | Built |
| Everything a profile starts ends with it. After ten changes there and back, the number of elements and listeners is the same | Built: `npm run test:profiles` tests every profile in the list |
| Values that change many times a second (`app.position`) are read only by the part that shows them | Already so, to be kept |
| Nothing moves while the window is hidden or the music rests | Already so for objects. Each new effect has to do the same |

## 11. What was tested

Sample data, Chrome on Linux without a graphics card, 2026-12-31. "Today" is 0.15.0.0, the trial copy was a separate folder. The results of 0.16.0.0 itself are in [CHANGES_0.16.0.0.md](CHANGES_0.16.0.0.md#what-was-tested-and-what-was-not).

| Test | Today | Trial copy |
|---|---|---|
| 25 changes with the small player | Same song, queue, page and service each time. The position went on. Typical 43 ms, longest 73 ms | |
| 15 changes with player and record | The same. Typical 58 ms. Elements 15,469 to **54,025** | Typical 36 ms. Elements 5,156 to **5,156** |
| Opening and closing the player 8 times | 3,789 to **8,397** elements | 3,736 to **3,736** |
| Requests to the service because of a change | Only the credits, when their panel opens | The same |
| A profile that crashes, at the start and on a change | **Empty window.** Another choice does not help | The Default appears with a message |
| Three changes at once | The last one wins | |
| 5 services × 5 profiles × 7 views | 175, no errors | 175, no errors |
| A setting with an unknown value | **All settings lost** | Not tried |
| Script and style at the start | 484 kB and 198 kB | 263 kB and 45 kB, plus the parts and the one interface: together roughly 350 kB and 95 kB |

The times include a software-drawn 3D object and say little about a real computer.

**On Windows with real playback**, version 0.16.0.0, signed out, YouTube Music: 23 changes, the music never paused or jumped, a new interface stood after typically 52 ms. After 20 changes with the record, 0.15.0.0 held 73,572 elements and 0.16.0.0 held 6,002. All numbers are in [CHANGES_0.16.0.0.md](CHANGES_0.16.0.0.md#what-was-tested-and-what-was-not).

**Not tested:** anything of this on macOS.

## 12. Decisions

P1 to P3 were accepted as recommended on 2026-12-31. P4 and P5 stay for later.

| # | Question | Recommendation |
|---|---|---|
| P1 | One profile for all services, or one for each service? | One for all, as today. "Follow the music service" stays the default. Editorial is one identity, not five |
| P2 | Does Editorial take part in the shared colour themes? | No, own colours as options. Clair to Sakura were made for the Defaults |
| P3 | May a profile bring its own settings window and full-screen view? | Not at first. Shared window with the profile's colours and typeface. Full screen can become optional when the design asks for it |
| P4 | A change where both interfaces are visible at once? | Later, after a trial with video and on Linux |
| P5 | Profiles from other people? | No. They would run code with access to a signed-in session. This needs a security design |
