# What changed in 0.19.1.0

2026-12-31. Y2K Chrome only. 0.19.0.1 was used on Windows while the computer was measured from outside: **58% of one processor core and 20% of the graphics card on average, against 8% and under 1% in Editorial.** Songs and pages were not the same, so this is a first impression and not an exact pair.

The page itself (text, lists, buttons) costs about the same in both. The live metal made the difference, for four reasons.

| What it did before | Why that was expensive | Now |
|---|---|---|
| It drew as fast as it could, all the time | It should do that only for a moment after a change, such as another song. But the service sends a fresh copy of the song several times a second, and each copy looked like another song. So "a moment" never ended | It watches the song's id. An id stays the same |
| Between two pictures it asked "is it time yet?" on every picture of the screen, 120 times a second | Each question wakes the whole page | It sleeps until the next picture is due, 24 a second while the metal only drifts |
| Each pixel was calculated with the full recipe for any material: wood, plastic, rough or smooth | Polished chrome needs only one thing: what does it reflect? | A recipe of its own with one look into the room |
| Over an artist's moving picture lay three effects, one after the other | The whole window was mixed again for each of them, on every picture of the film | One sum for each pixel makes the same two colours |

The small star on the time line no longer pulses. It looked nice, and it kept the page awake the whole time.

## How it was checked

In a browser with made-up music that behaves like a real service (a fresh copy of the song four times a second): 51 pictures a second before, 28 after. Pages were compared by eye before and after. Real savings on Windows are in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) once they are measured.
