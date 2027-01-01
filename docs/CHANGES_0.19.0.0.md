# What changed in 0.19.0.0

2026-12-31. The first prototype of **Y2K Chrome**, a second profile of our own. Local only.

## What you see

| Page | What the metal does there | What is real |
|---|---|---|
| Album, playlist, mix | A spine. Each song is one piece of it, and it goes past while you scroll | A thorn is as long as its song, and the thorn of the song that plays glows. The ground has the colour of the cover |
| Artist | Blades from both sides | The moving picture and the artist's own lettering, where Apple's public page has them, else the photograph. "Original picture" takes the two colours away |
| Home | A web that holds five covers | The first five things your service shows. All of its sections follow below |
| Library, search, explore | Blades at the upper edge | Plain on purpose, in this step |
| Large player | Claws around the record (a ring since 0.20.0.0) | The same record, CD or cassette as everywhere. Queue, lyrics and credits stand beside it |
| Player, everywhere | No bar. Buttons sit in the rings, and time runs along the blade | The same buttons, seeking, volume and quality as in every other interface |

The globe on album pages is a drawn pattern and shows no place. Nothing in this profile invents a fact.

## How it works, in simple words

**Shapes.** Metal like this is not drawn by hand. `stage/forge.ts` fills a block of small cells with one number each: how far is it from here to the metal? Where two strands come close, the numbers melt into each other. That is what makes it look poured. Then a skin is laid around it. `stage/objects.ts` holds the recipes: a few lines of numbers for each shape.

**When.** A shape is made the first time you need it, in a *worker*: a second line of work beside the interface, so the page does not wait. It takes 0.1 to 0.3 seconds and is kept while the profile is worn. The plan was to make shapes while building the app. That needs several megabytes of files, and the app's own safety rules forbid it to load files that way.

**Light.** Chrome has no colour. You only see what it reflects. So `stage/chrome.ts` paints a small room in the colours of the page, and the metal reflects it. The room turns slowly, and the metal seems to flow although nothing moves.

**The spine** is one piece, repeated. The first version cut pieces straight, which cut thorns in half. Now the cut follows the thorns, so each belongs to one piece and can have its own length. A test checks that pieces fit.

**Between pages** the old metal melts to a thread in 0.3 seconds and the new one grows from a thread in 0.8 seconds. Each vertex knows how thick the metal is there, and moves inwards by that much. Titles drop in letter by letter.

## What keeps it light

- One picture for all metal, not one for each object.
- At most about 30 pictures a second while it drifts, about 11 while another window has your attention, none when TAORUS is hidden or in full screen.
- A slow computer gets fewer pixels, never fewer buttons.
- With reduced motion the metal is drawn once and stands still.
- If 3D cannot start, every page still works. Only the metal is missing.

## Outside its own folder

- `title.ts` and `facts.ts` moved from Editorial to `ui/src/lib/`, because both profiles use them. Nothing in them changed.
- `ArtistName.svelte` accepts a height for large lettering. Without it, it is as before.
- `palette.ts` can make a colour louder (`vivid`).
- Six typefaces were added, all under the Open Font License.
- One line in `profiles/index.ts`.

## How it was checked

See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).
