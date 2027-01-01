# Where TAORUS uses resources

State of 2026-12-30, version **0.12.5.0**, before any change of this milestone. Read from the code, and measured where a number is given. The numbers and how they were taken are in [docs/performance/README.md](../performance/README.md); they stay the baseline.

**How sure is each statement?** "Measured" was measured. "Read" follows from the code. "Likely" is a reasoned guess. "Unknown" is unknown.

## The short answer

1. **TAORUS is about six programs.** One small program in Rust (about 5 MB) and a browser, Microsoft's WebView2, which runs our interface and one official page for each service. Nearly all memory belongs to that browser.
2. **It does not use WebGPU.** The records are drawn with **WebGL 2** through three.js. The "GPU process" in the task manager is the browser's own graphics process. It draws **every** page: our interface, Apple's page, all covers, blurs, and the 3D object.
3. **The 3D objects are not the reason for 400 to 700 MB.** A record holds 9 to 32 MB of textures and 0.05 MB of shapes. The rest of that process is pictures, layers and film, ours and the official page's.
4. **An earlier service stays loaded on purpose, but not for ever.** After 30 seconds it sleeps, after 5 minutes it is closed. During these 5 minutes its memory is still counted. Whoever tries all five services within 5 minutes has all five loaded. That explains peaks near 1,800 MB.

## Words used here

| Word | Meaning | On Windows |
|---|---|---|
| **In memory** | Occupies the computer's RAM right now | Private working set. Task Manager shows this |
| **Asked for** | What a program holds, in RAM or moved to disk | Private bytes, or "commit" |
| **Graphics memory, own** | Memory only the graphics chip uses | Dedicated usage |
| **Graphics memory, shared** | Ordinary RAM lent to the graphics chip. The laptop's Radeon 780M is part of the processor, so nearly all of its memory is this kind | Shared usage |
| **Kept for reuse** | Could be loaded or calculated again, kept to be fast | Caches |
| **Needed now** | An operation would stop without it | Playing song, visible page |

A sleeping page leaves "in memory" but stays in "asked for". Only closing it gives both back. A low number in Task Manager alone therefore proves little.

## Memory by process

Measured on the owner's laptop, 0.11.0.0, one service, idle:

| Process | In memory | What it does |
|---|---:|---|
| Graphics process | 257 MB | Draws all pages |
| Official page (Apple Music) | 153 MB | Apple's own web player, with its own programs and data |
| Interface of TAORUS | 32 MB | Everything you see |
| Browser process | 29 MB | Windows, permissions, coordination |
| Network, storage, crash handler | 16 MB | Loading and saving |
| `taorus.exe` | 5 MB | The core in Rust |

- Each further service adds a page of **120 to 230 MB** while awake (measured), plus its share of the graphics process.
- The official pages are not ours. We can put them to sleep, stop them from drawing, or close them. We cannot make them smaller.

## The graphics process

It gives one sum for all pages, and Windows does not split it. We therefore switched parts off one at a time (0.12.2.0, empty profile, Apple Music):

| Moment | Asked for |
|---|---:|
| Home, idle | 145 to 180 MB |
| Album open, song playing | 353 to 375 MB |
| Large player open, first seconds | 656 to 663 MB, since 0.12.5.0 554 to 572 MB |
| 20 s after closing it | about 240 MB |

What the large player adds, about 295 MB before the changes:

| Part | Size | Why it is there | Can it go? |
|---|---:|---|---|
| Blurred background | 115 MB | A blur as large as the window needs several copies of the window | Done in 0.12.3.0: drawn once, 96 points wide |
| The 3D object | about 30 MB | Textures, and the canvas with its depth and smoothing buffers | Only partly, see below |
| Frosted glass | nothing measurable | | |
| Not explained | about 160 MB | **Unknown.** Lyrics and unpacked covers are candidates. Not tested | Open |

**What the 3D object holds** (measured by counting every upload):

| Object | Just shown | With back, inside and extras seen | Shapes |
|---|---:|---:|---:|
| Record | 8.7 MB | 32.0 MB | 0.05 MB |
| CD | 14.3 MB | 37.2 MB with a booklet spread | 0.05 MB |
| Cassette | 26.6 MB uploaded, about 13 MB of it twice | 47.9 MB uploaded | 0.23 MB |

- A picture of 1,024 by 1,024 points needs 4 MB, and 5.6 MB with its smaller copies. It does not matter how small the JPEG was.
- The canvas needs more on top: width × height × 4 bytes, several times over for smoothing. At 1,700 × 1,000 points with four samples that is about 60 MB. **Calculated, not measured.** The canvas is limited to 1,700 points on its longer side.
- The textures must stay while the object can be seen. All of them, and the whole WebGL context, go when the player is closed.

**Open question, measured but not explained:** the graphics process holds about **458 MB** idle in the owner's own profile and about **157 MB** in an empty one, at the same window size. It is there from the first seconds. Covers, blur and glass were ruled out. The first suspect is what Apple's signed-in page shows. Since 0.12.5.0 the measuring session counts pictures, films and canvases on every page, to find it.

## Processor

| Moment | Load, % of one core | Source |
|---|---:|---|
| Idle, 0.11.0.0 | 21.9 | Measured. Apple's hidden page was playing moving pictures |
| Idle since 0.12.0.0 | 0.4 | Measured, screen locked |
| One service open, nothing playing, in the automatic tour | 2 | Measured |
| Record on screen, loading and turning | 38 on average | Measured |

What runs while nothing is touched:

| Clock | How often | Where | Needed? |
|---|---|---|---|
| Official page reports its state | 1 s, and only sends what changed. A sign of life every 5 s | `bridge/src/runtime.ts` | Yes: the core notices a dead page after 15 s |
| Core looks for silent and unused pages, saves settings | 2 s | `main.rs`, `hub.rs` | Yes |
| Interface moves the position | 250 ms, **also while nothing plays** (it then returns at once) | `app.svelte.ts` | Could stop with the music. Tiny |
| 3D drawing | 60 pictures a second, only while something moves | `theater.ts` | While a record turns. 30 would do |
| Clean-up of old albums | 60 s, **only while an object is shown** | `PhysicalMedia.svelte` | See "Kept too long" |

## Graphics load

- Idle: 0%.
- Large player: 5.8% before, 3.2 to 3.3% since 0.12.3.0.
- The turning record makes up about 40% of that, because every one of its points is lit anew 60 times a second. Its shape hardly matters.

## Disk

| What | Where | Limit |
|---|---|---|
| Browser profile: sign-ins, cookies, cached files of our interface and all five services | WebView2's data folder of TAORUS | The browser decides. **Size not measured yet** |
| Settings | `settings.json` | A few KB |
| Home page of each service, for a quick start | `localStorage`, `taorus.home.*` | One page each |
| Playlist collages | `localStorage` | 400 playlists |
| What was found about artists | `localStorage` | 60 artists, a day each |
| Album designs | `localStorage`, only with "Keep each album's design" | 2,000 |
| Measuring sessions | `performance/` | Until deleted |

TAORUS writes no temporary files and no downloaded pictures of its own.

## Network when nobody does anything

- The official page of the service in use keeps its own connections. We neither start nor stop them.
- TAORUS itself asks only when something is opened. The exceptions are the album that follows in the queue (cover and facts, 9 s after an album starts) and the lyrics of the next song.
- Details in [NETWORK_REQUEST_WORKFLOW.md](NETWORK_REQUEST_WORKFLOW.md).

## The life of a service

The nine questions, for Windows. **On macOS and Linux there is no sleep**: a page stays fully awake until it is closed.

| Question | Answer |
|---|---|
| 1. What happens when a service is chosen? | The old one is told to pause. If the new page is closed it is created, if it sleeps it is woken (8 to 51 ms). The interface forgets its history and shows the saved home page |
| 2. What happens to the previous one? | It stays awake for 30 s, in case you come back. Then it sleeps. After **5 minutes** it is closed, or after **30** if a song is paused in it. A service that plays, or waits for you to sign in, is never touched |
| 3. Is its web view still there? | Yes, until it is closed |
| 4. Does its JavaScript still run? | For 30 s yes, although the page is no longer drawn (Apple Music, Spotify, Deezer). Asleep: no. Closed: it no longer exists |
| 5. Pictures, playlists, search results? | In its page: all of it until closed. In our interface: the last 40 pages of **all** services, as text and addresses without pictures |
| 6. Clocks and listeners? | Running until it sleeps, then frozen |
| 7. Kept on purpose | Sign-in (on disk), account state, volume, quality, paused song for 30 minutes, home page |
| 8. Should be released | The page after a while. That happens |
| 9. Kept without need | See the next table |

**Why keep it at all?** Closing a page at once would cost a cold start of 1 to 7 s on every return (TIDAL is the slowest, because its own check runs first), and would lose the paused song and its queue.

**Kept too long:**

| What | Why it is a problem | Size |
|---|---|---|
| Several services sleeping at the same time | 5 minutes are counted for each one. Trying five in a row keeps all five | Measured: five open 1,921 MB asked for, four asleep 1,337 MB, four closed 617 MB |
| 30 s awake after leaving | With quick changes all are awake at once, in full | 120 to 230 MB each, in memory |
| The last ten albums with their covers | Unpacked, about 4.7 MB each at 1,080 points, and the same again for an artist picture. The clean-up only runs while an object is shown. With the player closed they stay | Up to about 90 MB. **Calculated** |
| An artist's moving picture | Freed when its page is left. Good | None |

## Proposed life cycle

The names from the brief, on top of what exists:

| State | When | What is left | Way back |
|---|---|---|---|
| **Active** | Chosen | Everything | |
| **Suspended** | Another service was chosen, at the latest after 10 s of silence instead of 30 | The page, frozen, mostly on disk | 8 to 51 ms |
| **Dormant** | The two most recent are suspended already, **or** 5 minutes have passed | No page. Sign-in, account state, home page and settings stay. A paused song protects only the most recent service, for 30 minutes | 1 to 7 s, with the saved home page shown meanwhile |
| **Disposed** | TAORUS closes, or you sign out | Only the sign-in in the profile. After signing out, nothing | Cold start |

- **The new rule is the count.** At most one active and two suspended services. That caps the peak at three pages instead of five and keeps the quick way back between services you really switch between.
- A service that plays, is being signed in to, or waits for an answer is never closed.
- On macOS and Linux, where pages cannot sleep, only one is kept beside the active one.
- Expected: a peak of about 1,000 to 1,300 MB asked for with five services instead of 1,921 MB. **An estimate, to be measured.**

## What will be done, in order

1. The life cycle above.
2. Let go of album covers when the player closes.
3. Do not print a cassette twice (see [PHYSICAL_MEDIA_GENERATION.md](PHYSICAL_MEDIA_GENERATION.md)).
4. Search the unexplained 160 MB and 300 MB with the numbers of the 30-minute session.
