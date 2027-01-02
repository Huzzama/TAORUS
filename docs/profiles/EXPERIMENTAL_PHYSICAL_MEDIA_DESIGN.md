# Experimental: physical media

Written 2027-01-01. Status: **direction approved on 2027-01-01**, details may change after the prototype. One [study](experimental-studies/media.jpg) shows a sleeve back, a poster and a booklet spread as flat drawings.

## What does not change

The disc. Its finishes, colours, splatter, customization, CD and cassette stay as they are and keep the user's choices. The front of the sleeve stays the original cover, untouched.

## What can take the identity

| Object | Idea | Facts on it |
|---|---|---|
| **Back of the sleeve** | One colour, the album's sign, stripes at the top edge | Track list, year, label, length: only what the service or the sources gave |
| **Round label** | Ink on the pair's colour, side letter very large | Side, title, artist |
| **Poster** | Cover or photograph whole, the sign directly below its edge | Artist, album, year |
| **Booklet** | One black and one bone page. Large side letter left, text in the serif right | Lyrics, credits and stories with their sources, as today |
| **Photobook** | The photograph fills one page, its caption stands alone on a coloured one | Photographer, source and licence, as today |
| **CD and cassette inserts** | The name on its side, as on the album page | Same as the sleeve |

## Rules

- Lettering and colour never cover a face. TAORUS has no face detection, so in the first version the sign never lies on a photograph here. It stands beside or below it.
- Photographs in the photobook are never recoloured.
- The bar pattern on a poster is made from the song's name. It is drawn shorter than any product code, without digits, so that it cannot be taken for one.
- No QR code unless it leads to the album's real page.
- Missing facts leave an empty area. They are not replaced.

## How it connects to the code

Each profile already tells the shared painter which font to print with (`MediaStyle.print` in `ui/src/media/objects/common.ts`). Today that covers letters only. Two small additions are needed, both optional, so the other profiles keep their result:

1. `print.title`: a function of the profile that draws a title into a box. Without it the painter uses its font, as now.
2. `print.pair`: ground and ink for the printed parts. Without it the record's own design decides, as now.

What was painted has to be remembered separately for each profile, otherwise one profile would show another's print.

## Open

Whether paper wear and folds, which exist only in the poster references, should appear on printed things. Recommended: not in the first version.
