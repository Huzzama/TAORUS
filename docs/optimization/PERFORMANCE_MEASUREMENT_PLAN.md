# How performance is measured

For version 0.12.5.0 and later. The results so far are in [docs/performance](../performance/README.md) and stay as they are.

## Rules

1. **Compare only like with like.** The same computer, system, profile, window size, tool, and time since the start. A number from Linux says nothing about Windows, and Task Manager and our own numbers count differently.
2. **All processes together, always.** Our own program and its children (browser, graphics, pages) are added up, and also listed one by one.
3. **Two numbers for memory:** "in memory" and "asked for". Explained in [RESOURCE_USAGE_ANALYSIS.md](RESOURCE_USAGE_ANALYSIS.md#words-used-here).
4. **At least three runs** for a claim of less than 10%. One run is called one run.
5. **One change at a time.** Before and after on the same day.
6. **Screen on or locked is noted.** A locked screen draws less.
7. Something that gets worse is taken back or corrected, and written down.

## Words

| Word | How it is calculated |
|---|---|
| **Peak** | Highest sample |
| **Average** | Mean of all samples of the part |
| **Active** | Samples while music plays or within 10 s after an action |
| **Idle** | Nothing plays, nothing was touched for 60 s |
| **Retained** | Idle after an action, minus idle before it |

## What is measured, and where it can be

| | Windows | Linux | macOS | Tool |
|---|---|---|---|---|
| Memory for each process | Yes | Yes | No | Windows' counters, `/proc` |
| Processor for each process | Yes | Yes | No | The same |
| Graphics load and memory for each process | Yes | No | No | Windows' counters |
| Bytes received by each official page, requests, answers from cache | Yes | No | No | Web view |
| Bytes **sent** | **No** | No | No | The web view does not tell it separately. "Read and written" of the process holds it, mixed with disk |
| Requests of TAORUS, kind, wait, length, joined, dropped | Yes | Yes | Yes | Interface |
| Requests of our interface to picture hosts and open sources | Number and time | The same | The same | Interface. Sizes only where the host allows it |
| Work under way in the background | Yes | Yes | Yes | Interface: requests waiting, albums held |
| Cache size | Interface's own | The same | The same | Interface. The browser's disk cache: by looking at the folder before and after |
| 3D: shapes, textures, draw calls, triangles | Yes | Yes | Yes | three.js. **WebGL 2, there is no WebGPU** |
| State of each service: active, suspended, dormant | Yes | Yes | Yes | Core |

## Four fixed tests

| Test | Steps | Read |
|---|---|---|
| **A. Start** | Start, wait 5 minutes | 10 s, 60 s, 3 min, 5 min |
| **B. Five services** | Open one after the other, 20 s each, then wait 8 minutes | Peak, after 1, 3, 6, 8 minutes |
| **C. Objects** | Player open, record, CD, cassette, booklet, poster, close. Three rounds | After each round. The third must not be above the first |
| **D. Pages** | Ten searches, ten artists, ten albums, back to home | Before, after, 60 s later |

Baseline from 0.12.5.0 and before:

| Value | Result |
|---|---:|
| Idle processor | 0.4% of a core |
| Idle graphics | 0% |
| B, peak | 1,921 MB asked for, 1,651 in memory |
| B, after about six minutes | 617 MB asked for, 373 in memory |
| A, empty profile, 3 min | 496 MB asked for |
| A, the owner's profile, 5 min | 827 MB asked for |
| Large player, graphics process | 554 to 572 MB, 3.2% load |
| Apple Music home, covers unpacked | 56 MB |

## The session of 30 minutes

1. Settings, About, Performance, **Start**. A small sign shows the time. TAORUS notes a baseline at once.
2. Use TAORUS as in the brief: all five services, search, playlists, songs, lyrics, record, CD and cassette with booklet and poster, artists, other interfaces, back to earlier services, a few quiet minutes.
3. **Stop and save**, on the sign. Only this ends it, or four hours, or closing TAORUS.

It writes every 2 seconds, about 1 to 2 MB in half an hour. Its own load: to be shown by a run with and without it.

**Written down:** times, kinds ("artist page", "search"), numbers of processes, services by name. **Never:** titles, searches, artists, addresses, accounts, messages, cookies, keys.

**Added for this session:** a line for each change of a service's state, what waits in the background, how many albums and pages our interface keeps, and a baseline and an end line.

Afterwards `REAL_WORLD_SESSION_REPORT.md` in this folder answers: what happened, when memory rose, what stayed, what was let go, and which part deserves work.
