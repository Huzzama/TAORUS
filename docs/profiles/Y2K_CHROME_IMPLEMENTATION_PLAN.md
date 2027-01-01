# Y2K Chrome: implementation plan

Status, 2026-12-31 (local time): **approved, and built as a prototype in 0.19.0.0.** Local only. What was built and how it differs from this text: [CHANGES_0.19.0.0](../CHANGES_0.19.0.0.md).

## 1. What exists

Found by reading the code of 0.18.0.1.

**Profiles.** One folder and one line in `profiles/index.ts`. A profile is loaded when chosen, and may fail without taking TAORUS with it: the Default appears instead. It brings its own shell, options, colours, media style and movement. Services, queue, library, lyrics and playback are shared. Changing profile does not interrupt music.

**3D.** `media/theater.ts` holds one WebGL2 renderer with three.js 0.188. It asks for the economical graphics card, draws only while something moves, lowers its resolution when slow, stops when hidden, and frees everything when closed. It exists **only while a player with a record is open**. `AlbumObject.svelte` starts it again after a lost context and falls back to the flat cover.

**Physical media.** Record, CD, cassette, poster, booklet and photobook are separate objects. Their prints are painted on canvas by `paint.ts`, shared by all profiles. Vinyl finishes are separate from prints.

## 2. What is missing

| | Gap | Needed |
|---|---|---|
| Y1 | Nothing reflects | Painted room and physical materials |
| Y2 | 3D exists only in the player | A stage for the background, owned by this profile |
| Y3 | No heart shapes | Made when they are first needed, in a worker beside the interface |
| Y4 | Profiles cannot bring print layouts | Optional painters in `MediaStyle` |
| Y5 | Full screen and settings are drawn above all profiles in a shared look | An optional look from the profile. Editorial has the same gap (A2, A3 in its plan), so it is solved once for both |
| Y6 | The video is a separate window above the page | Cannot be changed. Chrome never crosses the video |

## 3. Main decision: one stage or two

In the second version the chrome lies **between** the title and the controls, on one see-through canvas that lets clicks pass. In the player a ring surrounds the record (claws until 0.19).

| | How | For | Against |
|---|---|---|---|
| **A. Two stages, never both drawing** (recommended) | The chrome has its own small renderer. In the player the claws stand still while the record turns | The record code stays as it is. A fault in one cannot break the other. Other profiles never load it | Two contexts exist at times. More graphics memory, to be measured |
| B. One stage for everything | Record and chrome in one scene | One context. Chrome could reflect the record | Rewrites working record code for all profiles. Nothing of the page could lie behind the record |
| C. One renderer copied to two canvases | Each picture is copied | One context | Copying each picture costs time, most on Linux |

**A** is the smallest change and can be taken back. Code shared by both (resolution, pausing, context loss) is moved into one small helper only where it is really the same.

## 4. Limits

| Limit | Consequence |
|---|---|
| A background stage is always there, unlike today's 3D | Strict frame limit, pause rules, an option to switch it off |
| Full screen with a record already had single pictures of 101 and 136 ms in 0.18.0.0 on the MSI | Look for the cause before adding more to full screen |
| The MSI uses its built-in graphics | That is the card to measure on, not the RTX |
| Glass with refraction draws the scene twice | One object, never in lists |
| WebGL cannot show or bend the page | Transitions are built from a mask and the room |
| Linux uses another engine (WebKitGTK), never tested for this | Own measurement. Windows results do not count for it |
| The build tool has dropped `font-stretch` before | Widths through a variable, and the built file is checked |
| Protected sound cannot be read | No false "reacts to music" |

## 5. Structure

```
ui/src/profiles/y2k/
  profile.ts   Shell.svelte   media.ts   look.svelte.ts
  pages/       one file for each kind of page
  stage/       the block that shapes are made in, the shapes, the worker, and what draws them
  prints/      painters for packaging
```

Nothing here is imported by another profile. New dependencies: **fonts only** (Michroma, Saira, Martian Mono, UnifrakturCook, Stalinist One, Bodoni Moda, Silkscreen), with licence files and a line in the third-party list.

## 6. Steps

| Step | Content | Gate |
|---|---|---|
| **0. Direction** | This proposal and the second sketches | **Approval** |
| **1. Prototype** | Chrome stage, the player creature, the album page with its spine, the artist page with film and lettering, and one liquid transition between them. Other pages keep a simple layout | Seen with real music. Numbers from the MSI. **Approval** |
| 2. Pages | Home, library, playlist, search, all with their hearts. Tall windows | Looked at with sample and real data |
| 3. Player | Bar, player, queue, lyrics | No interruption of music |
| 4. Physical media | Painters, one family at a time, starting with Specimen | Disc pictures equal before and after |
| 5. Full screen, settings | Shared extension Y5, then the looks | Defaults and Editorial unchanged |
| 6. Finish | Options for palette and movement, fallback pictures, keyboard, other scripts, Linux | Full check below |

Step 1 is small on purpose. If the background is too heavy on the MSI, that is known before eight hearts and nine pages exist.

Steps 2 to 5 depend on step 1. Step 4 needs no heart and could be moved forward.

## 7. Testing

- **Automatic:** type check, unit tests, the profile test with its 420 views and 72 changes extended by this profile, 90 quick page changes, contexts released after leaving the profile.
- **By eye:** every page at 1280, 1920 and in a tall window, in both poles. 100 real covers for contrast. Transitions in slow motion.
- **On the MSI, with permission:** picture times, graphics memory, music position during every transition. With and without the background.
- **Not disturbed:** Defaults and Editorial compared before and after.
- **Linux:** separately, and marked as untested until done.

## 8. Waiting for

Review of the [second sketches](y2k-studies/README.md).

## 9. New questions for the prototype

- Film of the artist and live chrome at the same time. Never measured.
- A spine for records with 1, 60 or 200 songs, and playlists.
- How fast the chrome is on the built-in graphics of the MSI with fewer triangles.
- The same pages in a small and in a tall window. Only 1920 by 1080 was drawn.
