# Experimental: screen specification

Written 2027-01-01. Status: **direction approved on 2027-01-01**, details may change after the prototype. Each page was drawn once as a [study](experimental-studies/README.md) at 1536 x 900 and looked at in Chrome. Home was also drawn at 1080 x 1920 and 2560 x 1080, the artist page at 2560 x 1080. None of them is the running app.

## Shared by all pages

- **Navigation** is four words at the top left: Home, Library, Search, Settings. The service and back stand beside them (not drawn yet).
- **The player is a plate** at the lower left, 560 px wide at most, with one cut corner. Play is the largest key. The bar pattern is the timeline and can be dragged. The pattern comes from the song's name, so each song has its own. It is not a product code and cannot be scanned.
- **The plate has its own place in the grid.** It never lies over songs or names. Lists end above it.
- Lyrics, queue, volume, save, quality and the other controls come from the shared kit. Those that do not fit open from the plate.

## Pages

| Page | Question it answers | Giant form | Composition |
|---|---|---|---|
| **Home** | What do I play now? | The name of the first suggestion | A wall of blocks without gaps. One block leads and takes two thirds. Others differ in size and colour. Real recommendations of the service fill it, in its order |
| **Library** | Where is mine? | The wall of signs | Heading and player left, three columns of signs right. Three views: signs, covers, list. Songs always use the list |
| **Album** | What is on it? | The name on its side | Name, songs, cover, in three vertical bands. Current song is a solid bar. Facts below the cover |
| **Artist** | Who is this? | The name crossing into the photograph | Photograph right, top songs left. Further down: albums as signs, then story, concerts and photographs in calm columns |
| **Lyrics** | What is being sung? | The current line, edge to edge | The line is sized to fill the width. The lines after it are solid, the one before is an outline. Long lines take two rows |
| **Search** | Did I find it? | The word being typed | The word is built letter by letter. Best result right, others as a plain list |
| **Full screen** | What does this record look like? | Song name behind the record | The real 3D record in front of the name. One band at the foot with bars as timeline. After a while only record, name and a thin timeline stay |
| **Settings** | How do I change it? | The list of sections | The calmest page. Bone ground, no signs, plain rows |

## When something is missing

| Case | What happens |
|---|---|
| No cover | The sign fills the cover's place |
| No photograph of the artist | The name takes the full width on a colour |
| Lyrics without times | A plain column in Archivo, no moving band |
| No lyrics | The page says so and offers the record |
| The service offers less on Home | Fewer, larger blocks. Nothing is invented |
| A very long list | Signs are drawn only for what is in view |

## Window shapes

| Window | Rule |
|---|---|
| 1920 x 1080 | The studies, a little larger |
| 2560 x 1440 | Same composition, more columns in Library. Text grows less than the forms |
| Ultrawide | The sign becomes one long line, the photograph gets wider. Reading columns stay at reading width |
| Vertical | Blocks stack. The player becomes a full-width band at the foot. Album: name on top, cover, then songs |
| Narrow window | One column. Signs keep their smallest size, then the plain name takes over |

## Seen in the studies and still to solve

- Home at 2560 x 1080: small blocks become flat and the sideways name is cut off. They need their own arrangement.
- In the letters, V and Y, and 2 and Z, are close to each other. They need another round.
- Home's lead block has an empty area between facts and player. It could hold the first songs.
