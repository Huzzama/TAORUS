# Experimental: motion specification

Written 2027-01-01. Status: **direction approved on 2027-01-01**, details may change after the prototype. The two videos among the references could not be opened, so this is our own idea and not an observation.

## Character

**Cut, slide, lock.** Editorial lets things glide like paper. Y2K Chrome lets them flow. Here flat pieces move along straight lines, fast, and stop hard. Nothing fades in slowly, bounces or floats.

- Only four kinds of movement: slide along one axis, open like a shutter, stretch a letter block, turn by 90 degrees.
- Typical time 180 to 420 ms. Fast start, hard stop: `cubic-bezier(.2, .9, .1, 1)`.
- Steps are allowed. A block may jump in three positions instead of sliding.

## Where it happens

| Moment | Movement | Time |
|---|---|---|
| Page change | The new ground colour pushes the old page out along one axis. Cover and sign travel to their new place | 420 ms |
| A sign appears | Its lines slide in from left and right in turn and lock | 320 ms, lines 40 ms apart |
| A sign is pointed at | Its two sets of corners swap. The disc letter turns once | 160 ms |
| Library to album | The chosen sign turns by 90 degrees and becomes the side band | 420 ms |
| Next song | The plate's text changes like a split-flap sign. The bars rearrange into the new song's pattern | 300 ms |
| Next line of lyrics | The band jumps to the next line, the letters stretch to the edges | 180 ms |
| Typing in search | Each new letter pushes the others and the word fills the width again | 140 ms |
| Artist opens | The photograph opens in vertical strips, then the name crosses into it | 420 ms |
| Into full screen | The plate becomes the foot band, the letters grow to fill the window, the record rises | 480 ms |
| Changing profile | The existing shared element change | as today |

## Rules

- **Never wait for movement.** Music, clicks and typing go on. A second click during a movement ends it and starts the next.
- Movement never touches playback or a crossfade.
- **Nothing moves by itself** while a page rests. The exceptions are the timeline, once a second, and the record, which the shared renderer draws already.
- Only `transform`, `opacity` and `clip-path` are animated. Letter shapes are not redrawn in every frame: a stretch scales the finished shape and swaps the exact one in at the end.
- At most one large movement at a time, and no more than about twelve moving pieces.

## Reduced motion

If the system asks for it, or "Strong motion" is off: pages change at once, signs appear finished, the lyrics band changes place without travelling. Everything stays usable.

## How it will be judged

On a real computer, not in a description: recorded frames during page change, full screen and lyrics, compared with version 0.21. Limits are in the [implementation plan](EXPERIMENTAL_IMPLEMENTATION_PLAN.md).
