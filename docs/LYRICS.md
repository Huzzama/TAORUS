# Lyrics

Checked 2026-12-30.

## Where they come from

1. The service's own timed lyrics (TIDAL has them for many songs).
2. Timed lyrics from [LRCLIB](https://lrclib.net).
3. The service's own words without times (YouTube Music gives only these).
4. LRCLIB's words without times.

The service is asked first. If it has nothing timed, or takes longer than 0.6 seconds (1.8 for Apple Music and Deezer, which may time every word), LRCLIB is asked too, and the first timed answer is shown. LRCLIB is asked for the exact song (3 to 26 KB in our tests), and only then searched (140 to 390 KB). Five known songs took between 0.14 and 0.33 seconds.

TAORUS never invents times. An LRCLIB entry must have the same title, the same artist and a length within three seconds. TAORUS does not use Musixmatch. Lyrics are kept in memory for the last 100 songs and not saved to disk.

LRCLIB is on from the start and can be switched off in Settings. It learns the title and artist of songs whose lyrics are opened, and of the next song in the queue when the present lyrics came from there. TAORUS names itself in the request.

## Words with times

| Service | Times for words | State |
|---|---|---|
| Apple Music | Its web player reads lyrics with times for words or syllables where they exist | Built. **Not yet seen with an account** |
| Deezer | Field `synchronizedWordByWordLines`, read by Deezer's own web player | Built. **Not yet seen with an account** |
| TIDAL, YouTube Music, Spotify | None known to us | Lines |
| LRCLIB | Lines | Lines |

Only **Apple Music Default** shows them: each word fills with light and rises a little. If there are no times for words, the line is animated as a whole. The other interfaces show lines.

## Following

Two states. **Following:** the middle of the line rests at 42% of the height. **Reading:** begins with the wheel, a finger, the scroll bar or a key that scrolls. Nothing moves by itself then. The round button, or choosing a line, starts following again. The code is in `ui/src/lib/follow.ts`.

## Is LRCLIB fit for a public application?

- **Technically, yes.** It is free, needs no key, and its [source](https://github.com/tranxuanthang/lrclib) is open.
- **Legally, not settled.** Listeners fill it. We found no statement that publishers license the words. That it is free to ask does not make the words free to distribute. TAORUS ships no lyrics, but shows them. Get legal advice before a commercial release.
- It is run by volunteers and could stop. The service's own lyrics keep working then.

## Musixmatch

Its own site could not be opened from our research environment, so these points come from directories ([publicapis.io](https://publicapis.io/musixmatch-api), [freeapihub.com](https://freeapihub.com/apis/musixmatch)) and need confirming at developer.musixmatch.com.

| Question | Reported |
|---|---|
| Free plan | For development and non-commercial use, about 2,000 requests a day. Another directory says 1,000 a month |
| Full lyrics | Free plan gives about 30% of each text. Full text needs a commercial licence |
| Timed lyrics | Commercial licence only |
| Price | Not published in what we could read |
| Attribution | Show its copyright notice and run its tracking script |
| Keeping lyrics | Only as the licence allows |

**Decision:** keep LRCLIB. Musixmatch would cost money, add tracking, and give less on its free plan. An unofficial Musixmatch endpoint is ruled out. Revisit if TAORUS is sold or a publisher objects.
