# Optimization, summary

State of 2026-12-30, version 0.12.5.0. The full numbers and how they were measured are in [README.md](README.md).

All Windows numbers come from the owner's laptop with the **screen locked**. Except for "own profile" they were taken **signed out, with an empty profile**. "Asked for" is what the processes hold, in memory or moved to disk. "In memory" is what takes up space right now.

## Before and after

| | Before | Now |
|---|---:|---:|
| Processor while idle, % of one core | 24.5 (0.11.0.0) | 0.4 (0.12.0.0) |
| Graphics chip while idle | 18.4% (0.11.0.0) | 0% (0.12.0.0) |
| Five services opened, highest, in memory | about 1,500 MB seen by the owner, 1,681 MB measured | 1,651 MB (0.12.2.0) |
| The same after about six minutes, asked for | 1,337 MB (asleep only) | 617 MB (0.12.2.0) |
| The same, in memory | 485 MB (asleep only) | 373 MB (0.12.2.0) |
| Apple Music idle, empty profile, asked for | | 496 MB (0.12.3.0) |
| Large player, graphics process, asked for | 656 to 663 MB (0.12.2.0) | 554 to 572 MB (0.12.4.0) |
| Large player, load of the graphics chip | 5.8% (0.12.2.0) | 3.2% (0.12.4.0) |
| Apple Music home, covers unpacked | 210 MB (0.12.3.0) | 56 MB (0.12.5.0) |
| Own profile, Apple Music idle, asked for | 790 MB (0.12.2.0) | 830 MB (0.12.4.0), **not better** |

## Goals

| Goal | State |
|---|---|
| 1,000 MB, 700 MB | Reached for five services after closing the unused ones: 617 MB asked for |
| 500 MB | Reached for one idle service in an empty profile: 496 MB asked for. Not in the own profile |
| 400, 300, 200 MB | Not reached. One idle service takes 219 MB in memory, but still holds 496 MB |

## What was tested

- Here: 174 interface and bridge tests, 66 Rust tests, 272 checks of the interface in a browser, type checks for Windows and macOS, and the real app on Linux, signed out.
- On Windows: build, start, all five services, waking, closing, reopening, the large player, a measuring session. **Signed out.** The app was only started in the own profile, not used.
- **Not tested:** anything that needs an account since 0.11.0.0, a page closing in the very moment it is chosen, the 30 minutes with a paused song on Windows, and macOS beyond type checks.

## Open

1. **The graphics process holds about 460 MB in the own profile and about 160 MB in an empty one.** The cause is not known. Covers, blur and frosted glass are ruled out. The next measuring session counts what each page holds.
2. Highest use with five services opened quickly is still about 1,650 MB, because pages are only closed after five minutes.
3. TIDAL needs 6 to 7 seconds at a cold start. Most of it is TIDAL's own check and loading.
4. About 160 MB of the large player are not explained.

## Next

1. A session of about 30 minutes in the own profile: Settings, About, Performance, Start, and "Stop and save" at the end. The report then becomes `REAL_WORLD_SESSION_REPORT.md` here, with recommendations.
2. Follow what it shows about the own profile. That decides between 700, 600 and 500 MB in real use.
3. Then measure once with the screen unlocked.
