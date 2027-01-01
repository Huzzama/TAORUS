# Performance

In short: [SUMMARY.md](SUMMARY.md).

What was measured, how, and what was done about it. Numbers without a source are marked as goals or guesses.

## Measuring a session

1. In TAORUS: Settings, About, Performance, "Start". The settings close and a small sign at the top shows the time.
2. Use TAORUS as always, about 30 minutes: change services, search, play, open records, CDs and cassettes, leave it idle for a while, and close the large player now and then.
3. Press "Stop and save" on the sign. The report is written at once, and the sign says where.

The folder is `performance/<number>/` in TAORUS's settings folder. On Windows that is `%APPDATA%\dev.taorus.client\performance`.

| File | Content |
|---|---|
| `REAL_WORLD_SESSION_REPORT.md` | The report, parts A to F. Part G is written afterwards from the numbers |
| `samples.jsonl` | Every two seconds, for each process: memory, processor, bytes, graphics |
| `events.jsonl` | Which kind of page was open, how long things took, what the 3D view held, how many pictures, films and canvases each page held |
| `system.json` | System, version, web view |

- **Not recorded:** titles, searches, artists, addresses, accounts, cookies, messages. Only kinds and numbers.
- It never acts by itself: no playback, no change to an account.
- It ends after four hours at the latest. If TAORUS closes before "Stop", the numbers up to then stay in the folder without a report.

| Value | Windows | Linux | macOS |
|---|---|---|---|
| Memory of its own, processor, bytes read and written | Yes | Yes | No |
| Graphics load and graphics memory for each process | Yes | No | No |
| Bytes loaded by the official pages | Yes | No | No |
| Loading times, 3D numbers | Yes | Yes | Yes |

Two numbers for memory, always of **all processes of TAORUS together**, web view and graphics process included:

- **In memory** (private working set): what takes up space in the computer right now. Task Manager shows this.
- **Asked for** (private bytes): what the processes hold, in memory or moved to disk. This only falls when something is really given back.

A smaller number may never come from leaving a process out, and a page that Windows moved to disk is not a smaller page.

## Baseline, 0.11.0.0 on Windows

2026-12-30, laptop with Ryzen 9 8945HS, 15 GB, Radeon 780M. Freshly started, Apple Music signed in and active, nothing playing, nothing touched, for 60 seconds.

| | Average | Range |
|---|---:|---:|
| Memory | 493 MB | 492 to 495 |
| Processor, % of one core | 21.9 | |
| Graphics, busiest engine | 18.6% | all engines together 24.1% |
| Graphics memory | 33 MB own, 426 MB shared | |

| Process | Memory |
|---|---:|
| Graphics process of the web view | 257 MB |
| Page of Apple Music | 153 MB |
| Interface of TAORUS | 32 MB |
| Browser process | 29 MB |
| Network and storage processes, crash handler | 16 MB |
| `taorus.exe` | 5 MB |

- **Which of the two pages is which is inferred** from size, not read from the process.
- An idle program that uses a fifth of a core and of the graphics chip is a fault. The video decoder was active in every sample. The likely cause is Apple's own page, which plays moving pictures in a window nobody sees. TAORUS's own interface used about 1.5% in a separate test in Chrome.
- The owner saw about **1,500 MB** in real use. That is with more services open, and it has not been taken apart yet. The session will show it.

The same program 41 minutes later, screen locked: 418 MB, 24.5% of a core, 18.4% of the graphics chip. Memory fell because Windows moved unused parts to disk: what the processes had asked for stayed the same (672 and 681 MB).

## 0.12.0.0 on Windows

2026-12-30, the same laptop, **screen locked all the time**. Measured with Windows' counters from outside, 60 seconds, Apple Music signed in, nothing touched.

| | 0.11.0.0, open 41 min | 0.12.0.0, open 2 min |
|---|---:|---:|
| Processor, % of one core | 24.5 | **0.4** |
| Graphics, busiest engine | 18.4% | **0.0%** |
| Read and written | 583 KB/s | 0.6 KB/s |
| Memory | 418 MB | 559 MB |
| Asked for | 681 MB | 712 MB |
| Graphics memory, own and shared | 35 and 410 MB | 13 and 297 MB |

- **The idle load is gone**, at least with the screen locked. 0.12.0.0 was also started while locked, which can explain part of the graphics result. To be repeated unlocked.
- **Memory with one service did not fall.** Two minutes after the start the graphics process alone holds 331 MB. The times since the start differ, and it is one run each.

### All five services, with an empty profile, signed out

A script pressed TAORUS's own buttons for 3:37 minutes while TAORUS measured itself. [Report and raw numbers](session-0.12.0.0-automatic.md).

| Moment | Memory |
|---|---:|
| Start, one service | 684 MB |
| All five services open, highest | **1,681 MB** |
| 100 seconds later, four of them asleep | **578 MB** |

- That is most likely the owner's 1,500 MB: every service that was opened stayed awake. A sleeping one fell from 120 to 230 MB to between 0 and 4 MB **in memory**. The next measurement showed that this memory was moved, not freed.
- Waking: Deezer played again 0.4 s after the click, Apple Music 0.2 s. Music started all three times it was asked for.
- With one service in use and nothing playing: 2% of a core.
- The record on screen: 38% of a core and 4% graphics on average while loading and turning, 2,808 triangles, 6 textures.

## 0.12.1.0 on Windows

The same laptop and method, screen locked. Two findings, and both led to 0.12.2.0.

| Idle, Apple Music, time since start | In memory | Asked for |
|---|---:|---:|
| 45 s | 533 MB | 717 MB |
| 100 s, after the page in use was asked to save | 432 MB | 713 MB |
| 180 s | 433 MB | 713 MB |
| 600 s | 300 MB | 715 MB |

| The tour with five services | In memory | Asked for |
|---|---:|---:|
| Average | 956 MB | 1,441 MB |
| Highest | 1,610 MB | 1,883 MB |
| Four asleep | 475 to 495 MB | about 1,396 MB |

- **Sleeping and saving move memory to disk, they do not free it.** Each sleeping page still holds 139 to 178 MB. That helps other programs, but the page has not become smaller. Only closing it does that.
- **Waking looked slow:** Apple Music was ready only after 3.4 and 3.6 s. The page reports every five seconds when nothing changes, and TAORUS waited for that.

## 0.12.2.0 on Windows

The same laptop, screen locked, empty profile, signed out.

| Five services, time since start | Asked for | In memory |
|---|---:|---:|
| 34 s, highest | 1,921 MB | 1,651 MB |
| 150 s, four asleep | 1,332 MB | 475 MB |
| 420 s, four closed | **617 MB** | 373 MB |

A closed service was ready again after 0.9 s (Deezer) and 0.1 s (TIDAL).

| Graphics process, Apple Music | Asked for |
|---|---:|
| Home, 60 s after the start | 145 to 180 MB |
| An album opened and a sample playing | 362 to 375 MB |
| Large player open, first seconds | 656 to 663 MB |
| 20 s after closing it | about 240 MB |

Parts were switched off one at a time to see what the player costs, about 295 MB in all:

- **The blurred background: about 115 MB.** Changed in 0.12.3.0.
- **The record: about 30 MB,** but 40% of the graphics load of the player.
- Frosted glass (`backdrop-filter`): nothing measurable.
- **About 160 MB not explained.** What lyrics cost was not tested, because they need an account.

**Open: the graphics process takes 456 MB in the owner's own profile and 145 to 180 MB in an empty one,** at the same window size and with nothing opened. It is highest, 924 MB, seven seconds after the start. The cause is not known. Signed in, Apple's page shows other things, so that page is the first suspect.

**Tried and not taken:** `--js-flags=--optimize-for-size` saved about 30 MB (6%) and can slow scripts down. A limit for graphics memory did not reach the graphics process.

## 0.12.3.0 on Windows

The same laptop, screen locked.

| | Asked for | In memory |
|---|---:|---:|
| Empty profile, Apple Music, idle 60 s | 508 MB | 251 MB |
| The same after 180 s | **496 MB** | **219 MB** |
| The owner's profile, idle 60 s | 801 MB | 666 MB |
| The same after 90 s | 797 MB | 457 MB |

The owner's own profile is no better in total than before (790 MB with 0.12.2.0). Its graphics process holds 427 MB, against 157 MB in the empty one.

## 0.12.4.0 on Windows, the owner's profile

Nothing touched, screen locked, one run for each version.

| Time since start | Graphics process, asked for | shared | All together, asked for | In memory |
|---|---:|---:|---:|---:|
| 10 s | 659 MB | 477 MB | 1,229 MB | 999 MB |
| 60 s | 459 MB | 344 MB | 835 MB | 689 MB |
| 5 min | 458 MB | 81 MB | 827 MB | 489 MB |

After 90 s it was 790 MB with 0.12.2.0, 797 MB with 0.12.3.0 and 830 MB with 0.12.4.0. **So nothing was gained in this profile when idle.** The cause of the gap is there from the first seconds, and smaller covers, blur and frosted glass did not move it. Since 0.12.5.0 the measuring session counts what the pages hold, to find it.

## What was changed

| Version | Change | Result |
|---|---|---|
| 0.12.0.0 | Hidden pages of Apple Music, Spotify and Deezer are not drawn | Idle processor 24.5% to 0.4% of a core, see above. Function: 115 checks on the real signed-out pages pass, and one that depends on the day's catalogue fails with and without this change |
| 0.12.0.0 | A service not in use sleeps, Windows only | 1,681 to 578 MB in memory with five services. Asked for: hardly less |
| 0.12.0.0 | One answer for the same question, pages shown at once | 5 repeated questions joined in the session, median page 0.2 s |
| 0.12.1.0 | Sleep after 30 instead of 60 seconds | Shorter peaks. Not measured apart |
| 0.12.1.0 | The page in use gives back memory after a calm minute | Page of Apple Music 111 to 15 MB in memory, all together 533 to 432 MB. Asked for: unchanged |
| 0.12.2.0 | A service left for 5 minutes is closed, 30 with a paused song | Windows, five services: 1,337 MB asleep to **617 MB closed**, asked for. On Linux, Deezer's page gave back its 392 MB |
| 0.12.2.0 | A woken page is asked to report at once | Apple Music ready after 0.05 s, Deezer after 0.01 s. Before: 3.4 to 3.6 s |
| 0.12.3.0 | TIDAL is asked only once it is there | The first question succeeds, twice of two. The page still takes 6 to 7 s at a cold start, because TIDAL's own check and loading take 5 to 5.5 s of it |
| 0.12.3.0 | Blurred colours drawn once, at 96 points | Large player, first seconds: 656 and 663 MB to **565 and 570 MB**. Its graphics load 5.8% to **3.3%** |
| 0.12.3.0 | The page below an open player is hidden | Together with the line above |
| 0.12.4.0 | Covers are asked for at the size the screen shows | Apple Music home, scrolled to its end: 210 to **78 MB** unpacked, no picture coarser than its place. The graphics process hardly changed: 565 and 570 MB to 554 and 572 MB with the large player open |
| 0.12.5.0 | The last kind of Apple Music pictures fits too | The same home: 78 to **56 MB** unpacked, none coarser than its place |
| 0.12.3.0 | TIDAL's mix covers with 640 instead of 1,500 points | 1.6 instead of 8.6 MB each, unpacked. Calculated |

## Goals

Same method, comparable use, cold and warm start noted. A goal is reached only by a measurement. "In memory" and "asked for" are kept apart, because only the second shows whether something was given back.

| Goal | Workload | State |
|---|---|---|
| 1,000 MB | Several services opened, after a minute | In memory: **reached with 0.12.0.0, 578 MB**, signed out, locked. Asked for: about 1,396 MB |
| 1,000 MB | Several services opened, after they were closed for not being used | **Reached with 0.12.2.0: 617 MB asked for, 373 MB in memory**, signed out, locked |
| 1,000, 700, 600, 500 MB | Average of a real session | Open. The automatic tour averaged 1,022 MB in memory with 0.12.0.0 and 956 MB with 0.12.1.0 |
| 500 MB | Fresh start, idle, one service | In memory: **reached with 0.11.0.0, 493 MB**. Asked for: 681 MB |
| 400, 300 MB | Fresh start, idle, one service | In memory: **219 MB** after three minutes with 0.12.3.0, empty profile, screen locked. Asked for: 496 MB, open. The owner's profile: 457 and 797 MB, open |
| 200 MB | Lightest use: one service, music on, small window, no 3D | Uncertain. In the baseline the processes that are always there took about 50 MB, the graphics process 257 MB and one official page about 150 MB. No feature will be removed for it |

## 3D: what was found

- **WebGL 2 through three.js, not WebGPU.** WebGPU cannot be the cause of the memory use.
- The library, about 150 KB compressed, loads when the player is first opened. The graphics context goes when the player closes.
- One object at a time. While one leaves and the next arrives there are two for about a second.

| In one picture | Before | 0.12.0.0 |
|---|---:|---:|
| Record: triangles, draw calls | about 800, 20 | about 2,800, 28 |
| CD | not counted | about 2,600, 31 |
| Cassette | not counted | about 4,300, 47 |
| Textures held | 5 | 5 to 7, up to 20 with a booklet |

These are small numbers for any graphics chip. What costs is not the geometry:

1. **Drawing 60 times a second** as long as music plays and an object is on screen, because it turns. Each picture covers the whole canvas with a light calculation for every point.
2. **Textures.** A sleeve side of 1,024 by 1,024 points takes about 5.6 MB on the graphics card with its smaller copies. Ten of them are 56 MB. The copy in ordinary memory is freed after the upload.

Changing between record, CD and cassette takes one step of 80 to 140 ms on a computer without a graphics chip. Shapes, textures and shader programs came back to the same count after two rounds, so nothing is left behind. Keeping all three ready would triple the textures to save that step, so they are made anew.

**A choice for later:** while an object only turns, 30 pictures a second would nearly halve its graphics load, and the turning label would look a little less smooth. Not done before the session shows what 60 costs on real hardware.
