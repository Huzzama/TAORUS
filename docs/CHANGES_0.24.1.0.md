# 0.24.1.0: three corrections

Nothing was redesigned. Each correction is at the place where the mistake was made.

## Liquid Glass: the drops in full screen

**What happened.** The large player and the full screen both put their drops into one shared place, `look.held`. When you went from one to the other, the new view filled that place at once. The old view still faded away for about a third of a second, and when it had gone it emptied the place behind it, with the new drops in it. The reload helped because then only one view had ever existed.

**What was changed.** Each view has a place of its own (`look.hold('player')`, `look.hold('full')`), and the frame draws the one that is open. A view that leaves can only take away its own drops. The drops, their sizes and their movement are the same as before.

## Repeat: the bar, the time and the words

**What happened.** TIDAL's page has two players and uses them in turn, so that songs follow each other without a gap. Its [public player code](https://github.com/tidal-music/tidal-sdk-web) shows this. When a song repeats, it starts in the second player, while the first one stays at its last second. TAORUS always read the first player on the page that had a source. So it went on reporting the end of the song.

The words had a mistake of their own in every service. Before the first line is sung there is no line to scroll to, so the view stayed at the end. Somebody who had scrolled by hand was not brought back either.

**What was changed.**

- The TIDAL bridge follows the player that is heard. Pausing, changing the volume and jumping use it too.
- `app.round` counts up when the same song begins again. It looks at the position, because the id does not change. The bar lets go of a place that was held, and the words go back to their beginning.
- A jump close to the end of a song no longer hides the new beginning.
- Spotify reports a place and a time, and TAORUS counts on from there. While it repeats one song, the count now begins again at the end of the song, until Spotify reports the new place.

YouTube Music, Apple Music and Deezer report the position of the one player that plays, so their bridges did not need a change.

## Pictures of artists

**What happened.** There were four causes.

1. Apple's addresses have open places for the size, like `{w}x{h}`. Liquid Glass and Experimental used a helper that does not know them, and asked for an address that does not exist. Every artist with a photograph from Apple but no film stayed empty.
2. No profile noticed when a picture failed to load. The space for it was already made, and the service's own picture already hidden.
3. A film that could not be played was asked for again and again.
4. TIDAL gives some artists the cover of an album instead of a portrait. TAORUS asked for it in a size that covers do not have.

**What was changed.** `ArtistExtras` in `ui/src/lib/artist.svelte.ts` now decides for all profiles:

1. The preferred photograph or film.
2. The picture of the service that is active: the wide one, then the portrait as large as it comes.
3. The portrait in the size it was given in, and the one from the list where the artist was opened.
4. Something the profile makes itself: a poured liquid in Liquid Glass, a sign on the field of colour in Experimental, the page without a picture in Editorial and Y2K Chrome, the usual round sign in the Defaults.

A picture is loaded out of sight first and is only shown once it has come. Each address is tried once for each visit. Another artist starts from nothing, so the picture of the one before cannot stay. Apple's pictures are still the preferred ones only while "Artist pages" is on. They are never used as a replacement for a service's picture that failed.

## How it was checked

- **Drops:** in Chrome with the test data, three times into the full screen and back with a window that changes its size, five quick changes in a row, and from and to the home page.
- **Repeat:** a test with two stand-in players for TIDAL. In Chrome: TIDAL Default, Liquid Glass and the full screen of Editorial, over the end of a song, also after scrolling and after a jump to the last second.
- **Pictures:** all four own profiles and the TIDAL Default with a good photograph, with a broken photograph and film, and with everything broken. Spotify and Apple Music Default with the last two.
- **Not checked:** real music with a real account, and real Spotify, Deezer and Apple Music while they repeat.
