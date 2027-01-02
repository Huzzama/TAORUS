# Experimental: implementation plan

Written 2027-01-01 against version 0.22.0.1. Status: **direction approved on 2027-01-01. Phase 5, the prototype, is built in 0.23.0.0.** See [what was built](../CHANGES_0.23.0.0.md).

## Audit: what exists and is reused

| System | Where | Use here |
|---|---|---|
| Profile contract | `ui/src/lib/profile.svelte.ts`, `ui/src/profiles/index.ts` | One folder, one line. No change |
| Playback, queue, services | `lib/app.svelte.ts`, `lib/controls` | As is. The profile only calls it |
| Pages and navigation | `lib/pageview`, `lib/pages`, `lib/album` | As is |
| Title cutting and fitting | `lib/title.ts` | Cuts "Remastered" and the like off before a sign is built |
| Lyrics, queue, credits, concerts, quality, menus | `ui/src/kit/` | As is, dressed by the profile |
| Artist pictures and videos | `ArtistBackdrop`, `VideoStage` | As is |
| Cover colours | `media/palette` | Chooses the nearest pair |
| Record, CD, cassette, booklet, photobook | `media/PhysicalMedia`, `media/paint.ts` | As is, with two optional additions for print |
| Flight between pages and profiles | `data-stage`, shared element change | As is |
| Options of a profile | `lib/options` | Colours, signs, pictures, noise, motion |

## What is new

| Piece | Job | Size aim |
|---|---|---|
| `sign.ts` | Letters as data, text in, one SVG path out. No drawing library | under 10 KB |
| `Sign.svelte` | One `<svg>` with one or two elements, plain name for screen readers | small |
| `pairs.ts` | Eight pairs, and the nearest one for a cover | small |
| `Plate.svelte`, `Timebar.svelte` | The player and its timeline | small |
| Pages | One file per page, as in the other two profiles | similar to Editorial |

A first version of the lettering exists as a study in `experimental-studies/mark.js`. It is a sketch to copy ideas from, not finished code.

## Concerns

| Concern | Answer |
|---|---|
| **Many signs in a large library.** Three hundred playlists as SVG | One path per sign, remembered by name and size. Only those in view are drawn. Measured with 500 entries in the prototype |
| **Reading.** Constructed letters are slow to read | Plain name always near. Can be switched off |
| **Accents and other scripts** | Accents are drawn before release. Other scripts use plain heavy letters |
| **One colour on large photographs** costs drawing on every frame if done live | The reduced picture is made once per photograph and kept, as Y2K Chrome does with its background. No live filter over moving content |
| **Turned text on Linux.** WebKitGTK ignores sideways writing inside buttons, which broke Editorial's spine in 0.22.0.0 | Signs are turned as shapes, other text by rotation. Every look is checked in WebKitGTK before it is shown |
| **Faces.** There is no face detection in TAORUS | The name crosses only the outer edge of a photograph, and is tested with many real artist pictures. A detector would be a new dependency and is not proposed |
| **Likeness to the game** | Own letters, no names or signs of it, checked against the references before release |
| **Videos lie above the page** | Names stand beside a video, never on it |
| **Changing shared print code** | Optional additions only, and a test that the other profiles' prints stay identical |

## Performance limits

The baseline is 0.21. This profile needs no second 3D scene, no shader and no blur, so it should cost less than Y2K Chrome. That is an expectation, not a measurement.

| Measured | Limit |
|---|---|
| Page at rest with music | No drawing except timeline and record. Not above Editorial on the same computer |
| Page change | No single stop over 50 ms on the test computer |
| Library with 500 signs | Opens as fast as Editorial's, within 10 percent |
| Memory after an hour and 30 page changes | Within 5 percent of Editorial |
| First opening of the profile | Under 250 KB of code and fonts |

## Phases

| Phase | Content | Ends when |
|---|---|---|
| **1 to 4. References, audit, definition, review** | These documents and the studies | The owner approves or changes the direction |
| **5. Prototype** | Signs with accents, pairs, plate, album page, full screen, two transitions, with real music. Library wall with 500 entries | Looked at and measured on Windows, looked at in WebKitGTK, and reviewed |
| **6a. Pages** | Home, Library, Search, Artist, Lyrics, Settings | Each works with all five services' data, including missing data |
| **6b. Printed things** | Sleeve back, label, poster, booklet, photobook, inserts | Other profiles' prints unchanged |
| **6c. Options and motion** | Colours, pictures, noise, reduced motion, profile change | Twenty changes of profile without interrupting music |
| **7. Quality check** | Below | Everything listed is done or named as not done |

Dependencies: 6a needs the prototype's signs and plate. 6b needs the two print additions. 6c needs 6a.

## Testing

- Automatic: a sign for every letter, digit and accent, the same input gives the same sign, no empty path, contrast of every pair, existing tests for losing nothing when the profile changes.
- By eye, rendered: each page at 1920 x 1080, 2560 x 1440, 3440 x 1440 and 1080 x 1920, in Chrome and WebKitGTK, with short, long, accented and Japanese names, without cover, photograph or lyrics.
- On a real computer: Windows with signed-in accounts, done by the owner or with their agreement. Linux counts as checked only after it ran on Linux. macOS is named as not checked until it is.
- Default, Editorial and Y2K Chrome: pictures before and after.

## Publication

Nothing of Experimental goes to GitHub until the owner says so. All work stays local.
