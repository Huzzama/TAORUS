# Editorial: motion

Status, 2026-12-31: partly built in 0.18.0.0, see [CHANGES](../CHANGES_0.18.0.0.md). Not built: the disc that leads into the player, the name that opens an artist, picture reveals, the wipe of colour between songs. The general rules in [MOTION_GUIDELINES.md](../MOTION_GUIDELINES.md) hold.

## Character

**Paper and light, not rubber.** Pages turn, pictures are uncovered, letters settle. Things are quick to leave and slow to come to rest. Nothing bounces, floats or pulses. When nobody acts, only the record turns and the progress moves.

One thing leads in every transition. The others follow or wait.

## Durations and curves

| What | Duration | Curve |
|---|---|---|
| Pointer and press | 100 to 140 ms | `cubic-bezier(.2,0,0,1)` |
| Menu, small panel | 180 to 220 ms, leaving 120 ms | the same |
| Line of lyrics | 260 to 380 ms, never longer than half the line | the same |
| Page to page | 420 to 560 ms | `cubic-bezier(.16,1,.3,1)`, fast start and long rest |
| Picture reveal | 500 to 700 ms | the same |
| Player open, close | 620 to 760 ms, closing 420 ms | Spring without overshoot |
| Song change | 500 to 700 ms | Reveal curve |
| Colour of a page | 400 to 600 ms | Linear in a perceptual colour space |

Text that must be read is in place within 300 ms, whatever else still moves.

## The transitions

| Moment | What leads | How |
|---|---|---|
| Home to album | The picture | It travels and grows to its new place. The field spreads from behind it. The title appears whole, line by line, from below its own baseline |
| Album to artist | The name | The small name fades, the large one is uncovered. The photograph opens from the edge it stands on |
| Back | The picture | The same way in reverse, and to the old place in the page |
| Player opens | The disc | It slides out of the cover, grows past the edge of the window and starts to turn. The player line becomes the controls at the foot |
| Player closes | The disc | It returns into the cover. If the cover is no longer on the page, it sinks into the player line |
| Lyrics open | The song title | It shrinks to its small place, the current line grows |
| Next line | The next line | It moves up and takes the large size. Size changes as one scaled block, so the text does not reflow |
| Next song | The colour | The new field is wiped over the old one in the direction you went. Title follows, then the picture |
| Settings | The page | It arrives from the right over the page, which stays still. Sections change inside |
| Another service | The three words | Navigation stays. The page leaves, the new service's lead arrives. No blank window |
| Another profile | The cover | The shared stage of TAORUS, unchanged |

## Picture reveals

A mask opens from one edge while the picture inside moves a few per cent the other way. Only when the picture is decoded. The space is reserved from the start, so nothing jumps. A picture that was on screen a moment ago is not revealed again.

## Rules

1. **Playback is never touched.** No animation waits for it, delays it or runs in its path.
2. **Input wins.** Every transition can be interrupted or reversed from where it stands.
3. **One shared element at a time**, two at most.
4. **Animate movement, scale, opacity and masks.** Not width, height, or blur over large areas.
5. **Colour changes once per song**, not with the beat. We have no access to the sound of most services.
6. **The film stands still.** The video lies above the page and cannot be masked, scaled or overlapped. The page arranges itself around it and waits until it has gone.

## Reduced motion

Designed, not switched off. The system setting and the one in TAORUS both count.

| Normal | Reduced |
|---|---|
| Things travel | They cross-fade in place, 150 to 200 ms |
| Masks open | Pictures fade in |
| The disc slides and turns | It stands still. The needle still shows the position |
| Lines grow | The current line changes weight and size at once |
| Colour is wiped | Colour fades |

## What it needs from the shared code

`lib/stage.ts` already carries a cover from one place to another when the profile changes. Editorial needs the same between two of its own pages, and in both directions. See step A1 in the [plan](EDITORIAL_IMPLEMENTATION_PLAN.md).

## Performance of these features

| Risk | Limit |
|---|---|
| Two full pages alive during a transition | The old one is removed when it ends, at the latest after 800 ms |
| Masks on very large photographs | The picture is requested in the size of its place, not in full size |
| Blending letters with a photograph | One area per page, never while it scrolls |
| Large type in many lines | Only the current line of lyrics is display type |
| 3D object together with a transition | The object draws once and moves as a picture, then comes alive |

Target: no frame over 32 ms during a page change on the MSI at 1440p, and 16.7 ms for most. To be measured in the prototype.
