# What changed in 0.15.0.0, and why

One way to show an album in all five services, albums made from long videos, photographs found on the web, and English everywhere.

Each part says what was there before, why it changed, what happens now and how it was checked. What was **not** checked is at the end of each part and in [the table](#what-was-tested-and-what-was-not).

## 1. One album page for five services

**Before.** Every adapter (the part that talks to one service) made its own line of text for an album, such as "Album · 2015 · 13 songs". The interface could only print that line. So the Apple Music look, which writes genre, date, length and copyright in different places, had good data for Apple and very little for the others.

**Now.** The adapters fill in facts and not sentences. The type is `AlbumInfo` in `crates/core`: kind, release date, genre, label, copyright, number of songs, length. `albumView()` in `ui/src/lib/album.ts` puts them into words, once, for every look.

```
service page -> its adapter -> AlbumInfo + songs -> albumView() -> any of the five looks
```

- What a service does not say is **left out**. Nothing is taken from Apple or guessed. Only Apple Music names a genre, for example, so the others have none.
- If a service gives no total length, TAORUS adds up the songs, but only when the whole list is there.
- Songs play through the service that is active. The interface does not know which one that is.
- The song that plays is marked on the page, and its album opens from the player.

**What we learn.** When five parts each write a finished sentence, the sentence cannot be used for anything else. Passing on facts and writing the sentence in one place is less code and gives the same result everywhere.

**Checked.** Automated tests with a different answer for each service. On Windows, signed out, the page was seen with a real album from each of the five services.

## 2. Albums made from one long video

**Before.** On YouTube many albums and mixes exist as one video. TAORUS showed one song of 50 minutes.

**Now.** For something you can play that has no album and lasts eight minutes or more, TAORUS asks for its parts. They become the songs of a **Virtual Album**. This name is always shown, so that nobody takes it for an official release. "Compilation" is only used when a service itself calls an album that.

| Comes from | |
|---|---|
| Title, picture, channel, length | The video |
| Songs and their times | YouTube's own chapters. If there are none, times in the description |
| Cover | The video's picture in its own shape, not cut to a square |
| Photobook | None. There is no release that photographs could belong to |

**Clicking a song** moves the original video to that second. Nothing is downloaded, cut or copied. Clicking a song of another video starts it first. The song that is marked follows the time, also when you move the bar. Shuffle is hidden because one video has a fixed order.

**How times are read** (`bridge/src/chapters.ts`). People write lists in many ways: `03:12 Song`, `Song - 3:12`, `1. [0:00] Song`, `00:00 - 03:10 Song`. The code reads every line with a time, takes the longest run in which times only go up, and needs at least three. If that fails there is **no** list, and the page says that the video names no parts. An artist is only shown when the text names one.

**Limits.** YouTube's chapters come from an address its own website uses (`youtubei/v1/next`). It is not a documented API and may change. Then the description is still read. The question is sent without your account. The other four services do not have such videos, so the adapter interface has a separate feature called `Chapters` that they do not claim.

**Checked.** With real videos, signed out: 22 and 16 parts found, and none invented for a concert and for a single song. On Windows with the real YouTube: a click on a song that starts at 957 seconds had the video at 958.8 two seconds later. The mark moved to the next song when it began.

## 3. Photographs from the web, for the photobook

**Before.** Photographs came from Wikimedia Commons only. Many artists have few there.

**Now.** If you switch it on, two services work together:

```
artist, album, year
  -> Tavily finds web pages and the pictures on them   (at most 10 for each search)
  -> Gemini reads address, title and description, and picks by NUMBER
  -> TAORUS checks each choice against the text
  -> your computer loads the picture and checks it
  -> photobook, at most 10, with source
  -> what is missing comes from Wikimedia Commons, then the album artwork
```

**Why not simply ask Gemini for pictures?** A language model can write an address that looks right and does not exist. So Gemini never writes one. It gets a numbered list and answers with numbers. A number that is not in the list is dropped. We also do not use Gemini's own Google Search, because its terms do not allow keeping the results.

**Gemini does not see the pictures.** It judges the words around them. No faces are compared.

**The limit of ten** is kept in three places: ten candidates go to Gemini for each search, the core returns at most ten, and the book prints at most ten. A second, wider search only happens when the first one gave fewer than four. More than two never happen for an album.

**What must be true for a photograph to be shown:**

1. The page or the description names the artist.
2. If it is called a photograph "of this album", the text names the album. If it is called "of that time", the text holds a year near the release. Otherwise the book says that the time is not certain.
3. The address is `https`, belongs to a public host, and was in the search result. Addresses inside your home network are refused.
4. The file really is a JPEG, PNG or WebP, up to 8 MB. The first bytes are read, not just the name.
5. Its short side has 480 points or more, and it is not a banner.
6. It does not look like one that is already in the book.

**Source.** Each page says "Photograph: *host*. All rights stay with its owner." and has a button that opens the page it came from. A picture anybody can see is not free to reuse. That is why the search is off until you switch it on, and why pictures are shown but not written into any file by TAORUS.

**What is kept:** the list of addresses for 14 days, an empty answer for one day, a failure not at all. The search uses your own Tavily and Gemini keys, which stay in the vault of the operating system.

**If it fails:** each source fails alone. A busy Gemini or a missing key is named in the window, Commons is still asked, and the album artwork is the last answer. Music does not wait for any of this.

**Checked.** Automated tests with invented answers, also bad ones (a number that does not exist, an address in the home network, a page about somebody else, 12 pictures). The book was seen with found, none, busy and without keys. On Windows without keys, the book asked first and then found a photograph with its author on Wikimedia Commons. **Not tested with real keys.**

## 4. The microphone

**Before.** The drawing was a tilted hand microphone made of several thin pieces. Its weight sat in one corner, and at small sizes the pieces ran together.

**Now.** An upright microphone on a stand, on the same grid as the other icons, centred, with one line width. It is in one place (`ui/src/kit/Icon.svelte`), so all looks have it.

**Checked.** Looked at in Deezer and Spotify at 1×, 1.5× and 2×, normal, hovered and active, and on Windows at 125 %. The Apple Music look uses a speech bubble for lyrics, as it did before.

## 5. English everywhere

**Before.** TAORUS's own words were English, but words that come from a service followed the language of the computer or account: "Álbum", "Escuchado recientemente".

**Now.** Each service is asked for English in its own way. **Your account's language is not changed.**

| Service | How | Seen on the real site |
|---|---|---|
| YouTube Music | The page's own language value | Signed out |
| Spotify | The language in the page's own questions | Signed out |
| Apple Music | The English that your country's shop offers | Its real answers |
| Deezer | Its English address, `/en/` | On Windows, signed out |
| TIDAL | The page is told that the browser is English | On Windows, signed out |

Song titles, names, playlists, descriptions and lyrics are not translated. One side effect: where a service keeps an English version of a title, you may see that one.

**A fault found on Windows.** The first build still had Spanish shelves on Deezer. We had checked Deezer's English address, but TAORUS opened it without `en`, and Deezer then chooses the language of the computer. TAORUS now opens `/en/`. The lesson: test the address that the app really uses, not one that looks the same.

Messages now use the same words everywhere: "Loading…", "No results found", "Unable to load this page".

## What was tested, and what was not

Tested on 2026-12-30 on Windows with the real services, an empty profile and no accounts, and in Chrome with sample data.

| | Tested and seen | Only automated tests or samples | Needs an account or key | Not done |
|---|---|---|---|---|
| Album page, five services | Page, cover, songs, date, length | | Whole songs instead of previews | |
| Playing from that page | Apple Music, Deezer, TIDAL, as previews | | Spotify plays nothing signed out | YouTube Music: an advert was running, so the song itself was not seen to start |
| Virtual album | 22 and 16 parts, jumping, moving on, a video without parts | | | A jump that an advert interrupts |
| No black area in Song mode | | Yes | The switch did not appear signed out | |
| Photographs from the web | | Yes, with invented answers | Tavily and Gemini keys | |
| Photobook without keys | Yes | | | |
| English | Home, search and an album of all five services on Windows, Deezer after the correction | | Your library in YouTube Music | |
| Microphone | Deezer, Spotify, Apple Music look | | | TIDAL's bar shows no lyrics button for the song we tried |
| Linux and macOS | | | | The app was not run. A Windows test says nothing about them |

YouTube adverts play as on YouTube's own page. TAORUS does not remove them.

## Why this number

Minor: new functions, nothing taken away. Settings, sign-ins and stored data of 0.14 are used as they are.
