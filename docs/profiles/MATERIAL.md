# Material 3 with a twist

The sixth profile of our own. Built in 0.26.0.0, from a brief and thirteen pictures the owner chose on 2027-01-02. The pictures are references and are not part of this project.

## The idea: Material, pasted up

Material 3 Expressive is the grammar: colour roles, shapes, springs, connected groups, a wavy progress line. The twist is the poster. The pictures show slanted panels, tapes with names, type that fills its place, pictures printed in two inks, and large plain shapes. So the system stays strict and the page looks as if somebody had pasted it up by hand.

Three things are never done: a wall of equal cards, a strip along the bottom, and a border where a change of tone is enough.

## Colour

One colour goes in, and Google's open library [material-color-utilities](https://github.com/material-foundation/material-color-utilities) gives back every role with a partner that can be read on it. TAORUS changes three things:

- The third colour stands across from the first, so every page has a second voice.
- The first colour keeps the strength of its source. A quiet cover makes a quiet page.
- The two large light surfaces are calmer than the library makes them, or a light green would glow.

| Where | Whose colours |
|---|---|
| Frame, home, library, search, settings | The accent the listener chose |
| Album and artist pages | Their own cover |
| The player, small, large and full screen | The song that plays |
| Each panel on Home | Its own cover |

So a new song changes the player and nothing else. Who wants the frame to follow the music switches that on. Light, dark or the system's choice, eight accents and any other colour are in the flower at the foot of the rail, and in Settings under Appearance.

## Type

One family, Google Sans Flex, from 30 % to 151 % wide. Every large name is set by `Block.svelte`: each line gets the width that fills its place, so a short word is broad and a long one is narrow. The letters are drawn for that width. Nothing is stretched. Weight 900 for names, 860 for headings, 640 to 680 for titles, 460 for text, even numbers for times.

## Shapes

`shapes.ts` draws fourteen shapes from simple functions. All have the same number of points, so each can turn into each other one. They mean something: a cookie is the place of a record, people have a shape each, every part of the library has its own pair. The cover in the player is a soft cookie while there is music, and square when it pauses.

## Places

| Place | Its form |
|---|---|
| Navigation | A rail. Its large button grows into the search, and the service stands along its side like the spine of a sleeve |
| Player | A column of its own at the right, in the colours of the song. On a narrow window only its spine stays |
| Home | Six slanted panels, each printed in two inks. The one that is pointed at opens and shows its picture as it is |
| Album | The name from edge to edge, a large shape behind the sleeve, a tape with the kind of record |
| Artist | A slanted cut. The photograph fills its side, natural and with nothing on it |
| Large player | The column grows out to the left. The record stands on slanted bands |
| Full screen | A poster of the song. The progress line runs around the record |
| Lyrics | The line that is sung lies on a tape |

## Motion

- The player opens out of its own column and goes back into it.
- Going on comes from the right, going back from the left.
- A pressed button changes its shape, and its neighbours make room.
- The wave travels while there is music and lies down when it pauses. The browser moves it by itself, so no script draws it.
- With less motion everything stands still and is simply there.

## Records, discs and cassettes

They are the shared objects, unchanged. The profile gives them a place, a shape behind them, its typeface on what is printed, and the needle that follows the song.
