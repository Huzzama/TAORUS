# What changed in 0.14.0.0, and why

Written to learn from: what the old version did, why that was a problem, what we did, and how we know it works.

## 1. Records: from one pattern list to ten finishes

**Before.** One function drew the whole record: the first cover colour as ground, then one of six patterns. A record could be black or coloured, nothing else. Clear vinyl was the same drawing, only paler.

**The problem.** Vinyl is a *material*. Paint on a circle cannot show that light passes through it, or that glitter flashes when it turns.

**Now.** Two steps are apart:

1. `pressing.ts` answers "what pigment lies where, and how much of it". The amount is stored in the transparency of the picture.
2. `shaders.ts` answers "what does light do with it". This is a small program on the graphics card and the same for all ten.

So Smoke is truly clear where there is no pigment, and closed where a cloud hangs. We did not write ten materials. We wrote ten patterns and one material.

**How checked.** A page that places all ten side by side, drawn by the real player's code: seven covers, from the front, the back, at an angle, turning. It showed mistakes that tests could not: marble was first too busy and then too empty, glitter lay in a visible grid, a label vanished on a grey record. All corrected.

## 2. Choosing: why your collection does not shuffle

**The problem.** The simple way is `list[number % length]`. Switch off one finish and the list is shorter, so *every* album gets another record.

**Now.** Each finish draws its own number from the album's seed, and the highest wins. Switching off Marble changes only the albums that were Marble. A test checks exactly this.

The seed came from the service's album number before. The same album looked different on TIDAL and Spotify. Now it comes from title and artist.

## 3. Settings: old choices stay

New installations start with Custom Color. Yours keeps what it had, because a new default must not change a choice someone made. Technically: a missing field in an old file is read as "off", while a fresh start sets it to "on". A test reads an old file.

## 4. Booklet: two chapters with their own life

**Before.** Album and song texts came together, and the poster, artist pictures and photographs were one row of sheets.

**Now.** The album is asked once. The song is asked when its turn comes. Both at the same time, neither waits. In the test the album's pages are the very same object before and after the song change, and only the song's part is new.

## 5. Research: a writer that is not trusted

**The problem.** Language models invent things that sound right.

**Now.** The writer has to copy a passage from its source word for word, and TAORUS looks whether it is really there. Names and numbers must be in the sources too. Whatever fails is not shown. An empty page is better than an invented story.

**Why not Google's own search in Gemini?** Its terms forbid keeping the results. Reading the terms before writing code saved us from building something we could not use. The comparison is in [BOOKLET_AND_RESEARCH.md](BOOKLET_AND_RESEARCH.md#which-services-and-why).

**Not tested with a real key.** You would need to make one yourself, and TAORUS never asks for it in a chat.

## 6. Artist pages: the wait was in the question, not in the pictures

**Before.** Three ways to find out who an artist is were tried one after the other. The film waited for the photograph. The concerts had no state, so an empty place could mean "loading", "none" or "failed".

**Now.** The ways run at the same time, and the first *certain* answer is taken. The film does not wait. The concerts say what is going on, and "Try again" asks at once.

**What we did not do.** A separate request for concerts. They stand in the same Apple page as the lettering, so it would have fetched one page twice. See [ARTIST_PAGES.md](ARTIST_PAGES.md).

TIDAL Default and YouTube Music Default now have all this too.

## 7. Small things found on the way

- If the story of one song failed while the next song had begun, the next one was not looked up. Corrected.
- Notes on Wikipedia pages could contain pieces of page styling. They are cut out.
- "Lyrics" in the booklet could end one song too early: it opened the right page, and then lyrics of an earlier song arrived and pushed it on. The booklet now holds on to the song that plays. Found with a real album in the Linux app.
- **Seen on the MSI, then corrected:** Translucent looked like Solid Color on a white page. The colour is now deeper at the rim and around the label and lighter on the far side, as in real clear vinyl. Compared before and after with four covers on white and on black.
- **Seen on the MSI, then corrected:** a source line showed notes that Wikipedia hides from its readers ("CS1 maint"). They are cut out.
- **Seen on the MSI, partly corrected:** the first look-up of an album took over 27 seconds. MusicBrainz allows one question a second and sometimes asks to wait, and several questions build on each other. The pages about who made the music now appear before the article is fetched. The article itself still takes its time, once per album.
- **Seen on the MSI, then corrected:** the page of one artist on Deezer stayed on grey boxes. Svelte needs a different key for each entry of a list, and our key was kind and id. When a service names one playlist twice in a list, two keys were the same and Svelte stopped drawing the whole page. The place in the list is now part of the key, in every list that comes from a service, in all five interfaces. `?twice` in the test page repeats every entry. With it, the old Deezer page showed the same fault and the new one opens. This fault was older than 0.14.
- Names of sources are cut between two words, with "…", and not inside one.
- The last line of long lyrics touched the page number. It has room now.

## How it was checked

| Check | Result |
|---|---|
| Interface tests | 279 pass |
| Core and app tests in Rust | 78 pass, 1 needs the network and is run by hand |
| Type checks for Linux, Windows and macOS | No errors |
| Turning, opening, returning: vinyl, CD, cassette | 30 checks in each of five interfaces, all pass |
| Papers, song change, ten finishes twice in a row | All pass. Textures held on the graphics card: the same after the second round |
| Artist page: waiting, failing, trying again | Seen in five interfaces |
| Real Linux app | Opens, reads an old settings file without changing it, artist page of Post Malone with lettering and film, a song playing (30 second preview) with a glitter record. MusicBrainz and Wikipedia refused this computer's shared address that day (503 and 429), so real booklet stories were not seen, only the message and "Try again" |
| Windows (MSI), signed out, empty profile, Deezer | All ten finishes, sleeve, poster, booklet with real stories, photobook and one artist page were looked at on the real graphics card. No flicker at rest. Moving pictures were not recorded |
| Windows, after the corrections | Translucent is clear on a light record, still subtle on a dark one. A booklet not looked up before: first new page after 13 seconds, complete after 23, with a story of the song. CD and cassette closed, open and turned. Artist pages of Metallica and Iron Maiden with lettering and concerts in about 3 seconds |
| Windows, normal profile | Opens, still signed in to YouTube Music, settings file unchanged, 460 MB in memory after 45 seconds. Nothing was played there |

All of this used invented music or public pages. Nothing was tested with a signed-in account in this version.
