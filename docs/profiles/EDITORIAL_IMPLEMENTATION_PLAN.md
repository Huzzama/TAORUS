# Editorial: implementation plan

Status, 2026-12-31: proposal. The album page is built as a prototype in 0.17.0.0. **Phase 6 starts only after the owner has seen and approved it.** All work stays local: no commit, build, tag or release on GitHub.

## 1. Where TAORUS stands

Found by reading the code of 0.16.0.0, except where it says measured.

**Ready:** a profile is one folder and one line. It is loaded when chosen, may fail without taking the others with it, keeps its own options, and can be changed without interrupting the music. That was tested in 0.16.0.0 with sample data for five services, and with real music for YouTube Music.

### Can be used as it is

| Part | For Editorial |
|---|---|
| `lib/app.svelte.ts`, services, queue, library | Everything about function |
| `lib/controls.ts` | Buttons and their rules, without a look |
| `lib/pages.ts`, `pageview.svelte.ts`, `searchbox.svelte.ts`, `reorder.svelte.ts`, `watch.svelte.ts` | Pages, search, sorting, lyrics timing |
| `lib/artist.svelte.ts`, `kit/ArtistName`, `ArtistBackdrop` | Photograph, lettering, moving picture, concerts |
| `media/AlbumObject` with `ObjectTools`, `ObjectNotes` | Record, CD, cassette, booklet |
| `media/palette.ts`, `lib/tone.svelte.ts` | Colours from covers with contrast |
| `kit/Artwork`, `Moving`, `Menu`, `Dialogs`, `Slider`, `VideoStage` | Shared behaviour |

### Not enough for Editorial

| | Finding | Consequence |
|---|---|---|
| L1 | `lib/stage.ts` moves shared elements only when the profile changes. Titles only travel, and each place exists once | Needs an entrance for changes inside a profile (A1) |
| L2 | Full screen is drawn above every profile, in one look | Needs an optional full screen from the profile (A2) |
| L3 | Settings know five fixed arrangements by name | Needs an optional arrangement from the profile (A3) |
| L4 | `kit/PageState` shows grey placeholders while loading | Editorial keeps the old page instead (own code) |
| L5 | The place in a page is lost when you go back or change the profile | Step 8 of the migration plan. "Back" inside Editorial needs the same |
| L6 | The video lies above the page | It can never be masked, overlapped or animated |
| L7 | Artist photographs come only when switched on, and faces are not located | Every artist page must work without one |
| L8 | No cut-out figures | Overlap only by blending or by placing |
| L9 | "Recent" and "new" depend on the service | Home maps what is sent, and invents nothing |

### Measured: empty space in today's Defaults

Rendered with sample data on 2026-12-31. The numbers are the empty pixels to the right of the page's content, inside the page area.

| Default | 1920 | 2560 | 3440 | Vertical 1080 |
|---|---|---|---|---|
| TIDAL | 40 | 40 | 40 | 20 |
| Apple Music | 40 | 668 | 1548 | 20 |
| Spotify | 24 | 440 | 1320 | 16 |
| YouTube Music | 268 | 908 | 1788 | 18 |
| Deezer | 282 | 922 | 1802 | 18 |

**Cause:** four Defaults limit the page to 1440 to 1700 px and keep it at the left. TIDAL has no such limit and has no gap. The repair is a small, separate task and **was not made**. Editorial avoids it by using the whole window and limiting only the length of text lines.

## 2. Changes to the shared code

Small, and each leaves the Defaults as they are. A profile that says nothing gets what it has today.

| | Change | Why not inside the profile |
|---|---|---|
| **A1** | `stage.ts`: a second entrance, "carry these named elements from this state to that one", with reduced motion and interruption | The measuring and the spring exist. A copy would drift |
| **A2** | `Profile.fullscreen?`: a component of its own. The shared one stays the fallback, also when the own one fails | Keys, idle time and the video rules must stay shared |
| **A3** | `Profile.settingsView?`, or a sixth arrangement | The settings and their logic must exist once |
| **A4** | Keep the place in a page and the search text (step 8 of the migration plan) | Helps every profile |

Order: A1 and A4 with the prototype if it needs them, A2 with the player, A3 last.

**Not proposed:** a layout engine, a component library, a theme language, or an animation library. The browser's own animation functions and the existing spring are enough so far. If the prototype proves otherwise, GSAP is the first candidate, and its licence will be checked then.

## 3. The folder

```
ui/src/profiles/editorial/
  profile.ts        name, options, colours, A2 and A3 later
  media.ts          how the object looks and rests
  Shell.svelte      navigation, player line, which page is shown
  pages/            Home, Album, Artist, Lyrics, Search, Library
  parts/            Display (fits a title to its place), Photo (reveal, crop), Facts, Index
  colour.ts         field, ink and signal from a cover, on top of media/palette.ts
  fonts.css         only loaded with this profile
```

Options from the start: ground (neutral, warm), light or dark, controls always visible.

## 4. Fonts and pictures

- Fonts come from the `@fontsource` packages (versions 6.x, licence file included), like Inter and Archivo today. They are packed into TAORUS. Nothing is loaded from Google while it runs.
- Added weight: about 280 kB for the Latin parts of Bodoni Moda with italic, League Gothic, Source Serif 4 and Courier Prime. They load only with this profile.
- The licences are added to [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md), where the present fonts are listed.
- No picture is shipped with the profile. The studies' photographs stay in the documentation.
- One picture per place, in the size of the place, through the existing cache.

## 5. Order of work

| Phase | What | Ends with |
|---|---|---|
| 1. Audit | This plan, chapter 1 | Done |
| 2. References | [Analysis](EDITORIAL_REFERENCE_ANALYSIS.md) of 13 images | Done, reopened if more arrive |
| 3. Definition | [Brief](EDITORIAL_DESIGN_BRIEF.md), [screens](EDITORIAL_SCREEN_SPECIFICATION.md), [motion](EDITORIAL_MOTION_SPECIFICATION.md) | Done as a proposal |
| 4. Review | The owner answers E1 to E6 | Direction approved 2026-12-31 |
| **5. Prototype, we are here** | Album page in the real application, with real covers. Then album to full screen | The owner approves what is seen on the MSI |
| 6a | Shell, player line, Album, Playlist | Can be used for a day |
| 6b | Fullscreen, Lyrics | |
| 6c | Artist, Home | |
| 6d | Search, Library, Queue, Credits | |
| 6e | Settings, welcome, all empty and error states | |
| 7. Checks | Chapter 6 | Report with pictures |

**Why Album first.** Every service has a cover for it, so it can be judged everywhere. It tests the riskiest claims together: colour from the record, a title that carries the page, and a list that is still comfortable. An artist page is more spectacular, but it would mostly test the photograph.

**What would make us stop:** titles from real libraries that break the composition too often, colours from covers that look accidental, or a page that is slower to use than a Default.

## 6. How it is checked

| | |
|---|---|
| Existing tests | `npm run test:profiles`, unit tests, type check. The Defaults must stay as they are, by comparing pictures |
| Content | One-letter, very long and unbroken titles. Cyrillic, Greek, Japanese, Korean, Arabic. 1, 12 and 300 songs. No cover, no year, no photograph |
| Colour | At least 100 covers, including white, black, grey, red and neon ones. Contrast computed for each |
| Sizes | 1920 by 1080, 2560 by 1440, 3440 by 1440, 1080 by 1920, narrow, and dragging the edge |
| Services | The functions of all five, with sample data. Real accounts only by the owner |
| Movement | Recorded and watched slowly. Interrupted half way. Reduced motion |
| Access | Keyboard alone, screen reader names, focus visible on every ground, 200 % text |
| Systems | Windows on the MSI and Linux are checked separately. macOS when possible |

A screen counts as visually checked only when it was rendered with real content and looked at.

## 7. Risks

| Risk | Answer |
|---|---|
| Beautiful with chosen photographs, poor with real ones | Judge the prototype with your own library |
| Too loud for every day | Calm pages for finding, loud ones only for listening |
| Controls hard to find | An option keeps them visible. Keyboard as in the Defaults |
| Looks like a template | The warning in the brief, and the ban on empty decoration |
| Old and unusual alphabets | Tested in the prototype, before more screens exist |
| WebKitGTK on Linux draws blends and masks slower | Measured before they are used on more than one screen |
