# Automatic session, 0.12.0.0

2026-12-30 on the owner's Windows laptop, screen locked, **empty web profile, signed out**. A script pressed the buttons of TAORUS's interface. This is not the real-world session, which needs a person. The raw files are on that computer in `The kitchen\measure-scratch\session-0.12.0.0`.

Steps: Deezer, play a sample, open the player with the record, close, then Spotify, Apple Music, YouTube Music and TIDAL for 12 seconds each, 96 seconds without a touch, Deezer and Apple Music again with a sample each.

| | |
|---|---|
| System | Windows 11, 16 threads, web view 159.0.4402.78 |
| 3D | WebGL 2.0 through Direct3D 11, Radeon 780M |
| Length | 3:37, 109 samples |

| | First | Average | Median | Highest | at | Last |
|---|---:|---:|---:|---:|---:|---:|
| Memory, MB | 684 | 1,022 | 1,010 | 1,681 | 1:30 | 973 |
| Processor, % of one core | 0.0 | 21.7 | 5.5 | 238.5 | 0:42 | 18.0 |
| Read and written, KB/s | 394 | 2,867 | 208 | 104,222 | 0:42 | 205 |
| Graphics, % | 0.0 | 0.9 | 0.0 | 8.0 | 0:42 | 0.8 |
| Graphics memory of its own, MB | 56 | 48 | 40 | 102 | 1:26 | 39 |
| Graphics memory shared, MB | 229 | 259 | 237 | 470 | 1:10 | 248 |

| Process | Memory, average MB | Highest | Processor, average % |
|---|---:|---:|---:|
| Graphics process | 295 | 500 | 3.6 |
| tidal.com | 131 | 161 | 0.9 |
| open.spotify.com | 129 | 290 | 2.3 |
| www.deezer.com | 127 | 367 | 1.6 |
| music.youtube.com | 115 | 213 | 2.3 |
| music.apple.com | 110 | 261 | 0.4 |
| Interface of TAORUS | 84 | 107 | 3.0 |
| Utility processes, five | 68 | 102 | 2.3 |
| Browser process | 45 | 56 | 3.1 |
| `taorus.exe` | 10 | 11 | 1.1 |

Falling asleep, memory of each page in MB. A page sleeps after a minute without use.

| Time | Total | Deezer | Spotify | Apple Music | YouTube Music | TIDAL, in use | Graphics |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1:35 | 1,489 | 209 | 227 | 131 | 213 | 148 | 255 |
| 2:00 | 1,215 | 134 | 140 | 131 | 169 | 141 | 254 |
| 2:15 | 1,004 | 3 | 135 | 121 | 145 | 124 | 233 |
| 2:30 | 819 | 3 | 0 | 120 | 120 | 124 | 230 |
| 3:00 | 577 | 4 | 2 | 0 | 0 | 120 | 230 |
| 3:14 | 578 | 4 | 2 | 0 | 1 | 120 | 231 |

| Page | First page shown after |
|---|---:|
| Deezer | 4.1 s, asleep 2.9 s |
| Spotify | 1.7 s |
| YouTube Music | 1.1 s |
| TIDAL | 5.7 s |

- 24 pages had to load, median 0.2 s, 95th 2.9 s. The interface stood still three times, 0.2 s at most.
- TIDAL's first question failed 13 ms after its page said it was ready, and the second try worked.
- One question for Deezer's lyrics failed. LRCLIB was asked instead.
- Loaded bytes were 4.6 MB, which is too little to be all of it.
