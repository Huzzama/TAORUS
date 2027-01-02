# Neumorphism

The fifth profile of our own. Built in 0.25.0.0, from fourteen pictures the owner chose on 2027-01-02. The pictures are references and are not part of this project.

## What the pictures have in common

- **Everything is one material.** Letters, knobs and honeycombs have the colour of the ground. Only light and shadow separate them.
- **The same form can stand or be sunk.** In the strongest posters a word changes from one to the other, from left to right or from head to foot.
- **Colour is light from below**, in the gaps between keys, behind letters, or at the bottom of a groove. It is never a painted card.
- **Grown forms** beside strict ones: six-sided keys, and threads like bone.
- **One signal colour**, dotted rings around a knob, wide and heavy type.

## What TAORUS makes of it

The window is one slab under one lamp at the upper left. What can be pressed stands up. What holds something is sunk in. The cover of the record is the light below.

| Place | Its form |
|---|---|
| Navigation | A channel with one raised key that slides to the open place |
| Player | The lower end of the slab: a groove filled with light and a cap with three ribs, a dish with a dome, a knob with a ring of dots |
| Home | A carved name, and a field of six-sided keys with the light of the cover between them |
| Library | Sunk names, covers that lie in beds and rise when pointed at, artists as six-sided keys |
| Album | The sleeve in a lit bed. Each letter of the name is sunk at its head and stands at its foot |
| Artist | The photograph lies below an opening, whole. Threads grow over the whole page and keep off it. Songs and sections are plates above them |
| Search | The word that was asked for, and the honeycomb in the colour of the song |
| Large player | A raised deck with a platter for the record. The line that is sung rises out of its well |
| Full screen | The same material at night: graphite, threads, light from behind them |
| Settings | Groups of switches are sunk, keys are raised |

**The name of the song is a second progress line:** what has played stands up, what is still to come is sunk.

## Colours and type

| Role | Value |
|---|---|
| Porcelain, ink, quiet ink | `#e4e7ee`, `#222a37`, `#4f596b` |
| Graphite, ink, quiet ink | `#23262e`, `#f1f3f8`, `#b4bbc9` |
| Light without a cover | `#ff7a1a` |
| Large names and headings | Unbounded 700 to 800 |
| Everything that is read | Onest, 480 to 720, with even numbers for times |

An album or song tints the porcelain very slightly. A test keeps every tint readable.

## States

| State | What happens |
|---|---|
| Rest | Raised, two shadows |
| Pointed at | The face gets lighter, covers rise a little |
| Pressed | The raised layer fades into a sunk one in 50 ms, and back in 170 ms |
| On | Stays down, and its sign takes the colour of the song |
| Keyboard focus | A dark outline. Never a shadow alone |
| Not available | Paler sign |

## Rules

- Every carved name is also real text on the page, for screen readers. With high contrast switched on, plain text is shown.
- Nothing lies on the photograph of an artist.
- Vinyl, CDs and cassettes keep their own materials. The deck only makes room below them.
- Reduced motion: nothing rises, slides or fades.

## How it is made

`relief.ts` is given a height for every point and works out light, shadow and the glow below. It draws into a hidden WebGL picture and copies the result into an ordinary one, clear where the surface is flat. So one picture lies on any ground, and it costs nothing after it is made. The name of a song is carved twice, raised and sunk. While the song plays only these two pictures are laid over each other, a quarter of a point at a time. Keys, channels and beds are plain CSS shadows. They are not animated: a pressed key only fades between two layers that are already there. Without WebGL names become plain text and everything else stays.
