# Less memory, report for 0.21

2027-01-01. Before is 0.20.0.0, after is 0.21. Every pair was measured with the same steps.

## Linux

The real app in a container, YouTube Music, Deezer, Spotify and Apple Music, signed out, window of 1280 x 820, **without a graphics card**. MB in all processes together, where shared parts are counted once (PSS).

The trip: YouTube Music, Deezer, Spotify, Apple Music, back to YouTube Music, about 15 seconds each. Averages of two runs before and three after.

| | Before | After | Change |
|---|---:|---:|---:|
| Highest | 2,058 | 1,257 | **-39%** |
| At the end, back on YouTube Music | 1,566 | 763 | **-51%** |
| Our own interface at the end | 805 | 252 | **-69%** |
| First page | 775 | 591 | **-24%** |
| With a song and the record on screen, two runs each | 1,128 | 786 | **-30%** |
| Processor time of the interface during the trip | 47 s | 40 s | **-14%** |

While a song plays with the record on screen, the processor numbers of single runs lay too far apart to say anything: this computer draws 3D without a graphics card, and adverts come and go.

### Why it was so much

1. **Covers were kept several times.** The web view painted pages through the graphics driver. The driver then kept its own copy of every cover it had seen, hundreds of MB. With each service came new covers, and the old ones stayed: our interface grew from about 300 to 850 MB. Now pages are painted on several processor cores. The graphics card still puts the layers together and draws 3D and film.
2. **Nothing was ever given back.** The web view waits until the whole computer runs short of memory. It can also do it earlier for each process, but only if that is said at the moment it starts. TAORUS says it now: from a third of 400 MB on a page drops what it does not show, from a half on also what it can make again. No page is ever closed for that.
3. **Two services at once.** The page of the old service stayed open while the next one loaded, the heaviest moment of all. Now an empty page closes first. One with a waiting song stays, so that its place in the queue is not lost.

If pages scroll less smoothly with your graphics card, start TAORUS with `WEBKIT_SKIA_ENABLE_CPU_RENDERING=0`. That turns the first change off.

## Windows

The MSI laptop, Radeon 780M, 1920 x 1052, 120 Hz, signed out. Private working set, which is what the Task Manager calls memory, in MB. Average of two runs each, in turns, without an advert. After is 0.21.0.3, and for the services 0.21.0.2, which treats them the same way.

| Memory | Before | After | Change |
|---|---:|---:|---:|
| Highest of the whole run, while the full screen opens | 1,484 | 1,382 | **-7%** |
| Default Home, a song plays | 537 | 480 | **-11%** |
| Home in Y2K Chrome | 615 | 576 | **-6%** |
| Large player in Y2K Chrome, vinyl | 760 | 636 | **-16%** |
| Full screen, vinyl | 747 | 646 | **-14%** |
| TIDAL after a change | 736 | 604 | **-18%** |
| Spotify | 1,033 | 738 | **-29%** |
| Apple Music | 1,072 | 795 | **-26%** |
| Deezer | 1,025 | 748 | **-27%** |
| Back on YouTube Music | 1,067 | 718 | **-33%** |
| The minute after the last change | 769 | 575 | **-25%** |

| Work | Before | After | Change |
|---|---:|---:|---:|
| Graphics card, large player with vinyl | 14.0% | 9.3% | **-34%** |
| Graphics card, full screen with vinyl | 16.0% | 11.3% | **-29%** |
| Graphics card, Y2K Chrome while paused | 5.4% | 0% | **-100%** |
| Graphics card, Home in Y2K Chrome | 5.5% | 5.3% | the same |
| Processor, large player, % of one core | 32.4 | 25.4 | **-21%** |
| Processor, full screen | 22.8 | 19.7 | **-14%** |
| Processor, Y2K Chrome while paused | 6.2 | 0.4 | **-94%** |
| Processor, Home in Y2K Chrome | 10.4 | 11.6 | **+12%, a little worse** |

The short stops when a large view opens (50 to 180 ms) did not clearly change: runs of the same version differ as much. In one of two runs, choosing Y2K Chrome stopped once for half a second, for a reason that is not known.

### Why it was so much, and what changed

1. **Other services stayed.** Two sleeping services were kept for five minutes. Now one is kept, and only if a song waits in it. Opening a closed one took less than about a second on this computer.
2. **Scripts kept a large reserve.** A setting of the web view (`--js-flags=--optimize-for-size`) makes them tidy up earlier. Our own page holds 81 MB instead of 155 in the large player.
3. **Metal moved without music.** Now it comes to a stand, and nothing is drawn.
4. **A turning record** is drawn 40 times a second instead of 60 on a fast display. While you touch it, it is 60 again.

### What did not help

- Five other settings of the web view: graphics memory limits, another drawing engine, a smaller reserve of processes.
- Asking for a clean-up after closing the large player. It seemed to save 35%, but the web view does the same by itself 15 to 25 seconds later. It is out again.
- Drawing the metal in strips to save the memory of its smooth edges. On paper 30 to 46 MB, measured about 10, for 40% more work on Home. It is out again.

## 200 MB

Not possible in this way of building. Idle, on Windows, the graphics process takes about 210 MB before TAORUS draws anything of its own, and the page of the music service about 220. Together they are over 400. Only an own player without the service's page could go lower, and the services do not offer one for everybody.

## Not measured

Accounts that are signed in, an hour of listening, Linux with a graphics card, and the 3 GB that were seen on a real Linux computer. In the container it was 2 GB. The causes are the same kind, but the percentages there can differ.
