# Profile migration plan

From the profile system of 0.15.0.0 to the one in [PROFILE_ARCHITECTURE.md](PROFILE_ARCHITECTURE.md). **Steps 1 to 7 were done in 0.16.0.0**, see [CHANGES_0.16.0.0.md](CHANGES_0.16.0.0.md). Steps 8 to 10 are open. The text below is the plan as it was approved, with notes where the result differs.

## The idea

Small steps. After each one TAORUS works, the five Defaults look the same, and the step can be taken back alone. No step changes an adapter or playback.

| Step | What | Needed before Editorial? | Risk | Version |
|---|---|---|---|---|
| 1 | Repairs: free the 3D object, safety net for a crash | **Yes** | Low | Patch |
| 2 | A settings file that forgives | **Yes** | Medium | Patch |
| 3 | A test that changes profiles | **Yes** | None for users | None |
| 4 | One folder for each profile, loaded when needed | **Yes** | Low | Minor |
| 5 | Options of a profile | **Yes**, storage and reading. The window for them comes with Editorial | Medium | Minor |
| 6 | The object without its toolbar | **Yes** | Medium | None visible |
| 7 | Page logic and rules of the controls as modules | **Yes**, the modules. Moving the Defaults to them can wait | Low | None visible |
| 8 | Place in the page and typed text survive | Good to have | Low | Patch |
| 9 | Service rules into `provider.rs` | Good to have | Low | None visible |
| 10 | Old single settings into their profiles | No | Medium | Later |

**Order:** 1 and 2 first, because they protect listeners today, Editorial or not. 3 before 4 to 7, so that every later step is checked. 5 needs 2 and 4. 6 and 7 depend on nothing and can change places.

```
1 ─┐
2 ─┼─> 3 ─> 4 ─> 5 ─┐
   │      ├─> 6 ────┼─> Editorial
   │      └─> 7 ────┘
   └──────> 8, 9 whenever it fits        10 later
```

## What stays as it is

- `bridge/`, playback, queue, sign-in, research, photographs, the shapes in `shared/`.
- The store `app` and all its actions. Things are added, nothing is renamed.
- `shelf`, `theater`, the objects, finishes and prints.
- The look of all five Defaults, `restage()`, the colour themes and their storage.
- The ids of the profiles (`tidal-default` and so on). They are in everybody's settings.

## Where the result differs from the plan

- `media.ts` stays in each folder, beside `profile.ts`, because the printed pages need it without the interface.
- Steps 1 to 7 are one version and not seven, because all of them were finished on the same day.
- The settings keep five fixed layouts. A profile picks one by name.
- The page logic is in two files: `lib/pages.ts` can be tested without a window, `lib/pageview.svelte.ts` adds what is open now.

## The steps

### 1. Repairs

**Free the 3D object.** When its view ends, `theater.ts` tells the shared shapes to let go of the surface. They stay in memory for the next view. *Two lines, in `objects/common.ts` and `theater.ts`.* Tried in a copy: the number of elements stays the same.

**Safety net.** `<svelte:boundary>` around the shell in `App.svelte`. On a crash: back to `auto`, one message, the error in the console. Tried in a copy, at the start and on a change.

*Risk.* A profile that is only wrong for a moment, for example with one odd song, is left as well. This is meant: an unusual interface is better than an empty one. If a Default itself fails, there must be no endless loop, so the second time a plain page with "Reload" appears.

*Back:* undo the change. No data is touched.

### 2. A settings file that forgives

- Read each field alone, and give a field that cannot be read its default.
- Keep unknown fields and write them back.
- Copy a damaged file to `settings.damaged.json` before writing.
- New command `change_settings` that takes only what changed. `app.save()` keeps its form, so nothing else has to change.

*Risk.* This is the file with everybody's choices. So: tests with real old files from 0.3 to 0.15 (without personal content), with odd values, empty files and half files. The first start of the new version puts a copy beside the file.

*Back:* the old version reads the file, because no existing field changes its name or kind.

### 3. A test that changes profiles

For each registered profile, with sample data in a real browser: the seven views for five services, ten changes there and back, the same song, queue and page, the same number of elements, no error, buttons for play and settings present, landscape and portrait.

It needs `playwright-core`, a free tool that is only used during development and is not part of TAORUS. A new profile is then tested without writing a new test.

### 4. One folder for each profile

- `profile.ts` in each folder. Media style, spring and small picture move there from `media.ts`, `index.ts` and `theme.ts`.
- `load()` in place of the fixed import, with "the last choice wins".
- The type of the settings layout becomes a class name that the profile sets.
- Fonts move to the shells. Figtree stays.

*Risk.* A profile that comes a moment later could show a short empty window at the start. The start therefore waits for it, as it waits for the settings today. To be looked at on Windows.

*Possible fault:* a font that is needed by the print on a record and not loaded yet. `PhysicalMedia` already waits for its typeface.

### 5. Options

- `profiles` in the settings, with the limits from the architecture.
- `lib/profile.svelte.ts`: reads, checks against the list, gives values and style names, resets.
- Tests: missing, wrong, unknown and old values. Two profiles do not touch each other. Global settings do not change.
- **No window yet.** The generated page of options comes with Editorial, when there is something to choose.

### 6. The object without its toolbar

Divide `PhysicalMedia.svelte` into `AlbumObject`, `ObjectTools`, `ObjectNotes`. `PhysicalMedia` puts them together again, so no Default changes.

*Risk.* The gestures, focus and arrow keys are fine work and easy to break. The checks from 0.14 (opening, turning, papers, in each of the five interfaces) are run before and after.

### 7. Page logic and rules of the controls

- Write `lib/pageview.svelte.ts` and `lib/controls.ts` from the five versions, with tests.
- **They are not the same everywhere.** Spotify's search in a list ignores artists, Deezer's does not. Such differences are kept as a choice, not made equal by accident.
- Move one Default as a proof. The others follow when somebody works on them anyway.

### 8. The place in the page

The history remembers how far a page was scrolled, and the text in the search field moves to the store. Side panels stay with their profile. "Back" gains from it too.

### 9. Service rules

`places` (Radio) and `makesCollages` in `ProviderInfo`. After that, no profile and no line of the store names a service in order to decide what is shown.

### 10. Later

`movingCovers` into Apple Music Default, `backdrop` into TIDAL Default, the folded columns out of the web view's storage. Each is read from the old place if the new one is empty, and the old place is not deleted for some versions.

## What could break

| Change | Who notices | Protection |
|---|---|---|
| Fields in the settings file | Whoever goes back to an older version loses the new options, not the old settings | Said in the changelog. A copy of the file |
| Type `Profile` | Only our own code | The type check names every place |
| `PhysicalMedia` | All five players | It keeps its name and its properties |
| Scoped styles in separate files | A shared part could look different, because the order of styles changes | Pictures of all five before and after |

## Going back

- Each step is a version of its own, and the older one stays on the computer as before.
- Steps 1, 3, 4, 6, 7, 8 and 9 do not touch stored data. The older version simply runs.
- Steps 2 and 5 only add to the file.

## When may Editorial begin?

When steps 1 to 7 are done and:

1. The five Defaults look as before. Pictures compared, on Windows too.
2. Music plays on through 20 changes with a real service, on Windows.
3. An empty test profile, one page with a play button, can be added by **one folder and one line**. It is removed again afterwards.
4. The open decisions P1 to P3 are answered.

Then Editorial starts with its brief: references, type, grid, colours, motion. Not with code.

## How the proposal was checked against TAORUS

| Has to work | Carried by | Checked how |
|---|---|---|
| Five services | Common shapes and `offers()` | 175 views with sample data, today and in the trial copy |
| Albums, singles, songs without an album | `albumView()` | Read, existing tests |
| Long videos and virtual albums | `app.virtual`, `app.part` | Part of the 175 views only with YouTube Music. Seen on Windows in 0.15.0.0 |
| Videos | `VideoStage` | Read. Not possible with sample data |
| Lyrics, queue, credits | `app`, not the kit | Read, existing tests |
| Artist pictures and concerts | `ArtistExtras` | Read |
| Vinyl, CD, cassette, booklet, photobook, poster | `shelf` | Pose survives a change: tested. Division of step 6: tested in 0.16.0.0 |
| Themes, reduce motion | `theme.ts`, settings | Read |
| Restart | `settings.profile` | Read, on Windows see the architecture |
