# What changed in 0.14.1.0, and why

The owner used 0.14.0.0 and found that the photobook and the booklet stayed empty. We followed every question that TAORUS asked for three real albums. There were several separate causes.

## 1. Every scaled photograph was refused

**Before.** TAORUS only accepts pictures from addresses it knows. For Wikimedia that was `upload.wikimedia.org`.

**Why it failed.** Wikimedia now sends the smaller sizes from `thumb.wikimedia.org`. TAORUS found photographs, read their licence and author, and then dropped them because of the address. Only originals that were small already came through. That is why one album had a single photograph.

**Now.** Both addresses are accepted, in the code and in the app's security policy (the list of places that the window may load from).

**What we learn.** Our tests used invented answers with the old address, so they stayed green. `ui/test/sheet/look.ts` now asks the real databases and prints what a book would get.

## 2. The artist's collection was looked for in one place only

Wikidata can name an artist's picture collection in two places. TAORUS read the first, and for many artists only the second is filled in. Now both are read. Files that say "this shows the artist" are asked for before the collection, because a collection can also hold fans in costume.

If nothing is from within two years of the release, the nearest years are shown and the book says so.

## 3. No story without MusicBrainz

**Before.** The only way to an article went through MusicBrainz. If it did not have the release, had no link, or was busy, the booklet had nothing.

**Now.** There is a second way: the artist's entry in Wikidata, then the record or song that names this artist, then its article. It starts when MusicBrainz takes longer than four seconds or has no story. If no article exists about the music, a page called "About (artist)" shows the beginning of the artist's article. It is never presented as a fact about the album.

### Several artists in one name

YouTube Music may name "Grupo Frontera, Bad Bunny" as one artist. Nobody has that name. If the whole name finds nothing, the first artist is tried. The whole name still goes first, because of "Tyler, The Creator".

An artist without a MusicBrainz number in Wikidata is found by the number of any music service.

## 4. The photobook waited for MusicBrainz

It only needs one year from there: when an old album first came out. It now waits four seconds at most and then uses the year that the service gives.

## 5. "Too busy" was kept as an answer

Wikimedia can say "too many questions" in a reply that looks like a good one. TAORUS kept it for a week as "nothing found". Now it is recognised, asked again, and never kept.

## 6. TIDAL did not take another sound quality

**Before.** TAORUS changes the quality by sending TIDAL's own page the same command that its settings send. The command carried only the new name, for example `HIGH`.

**Why it failed.** TIDAL reads two fields, `from` and `to`. It found no `to`, so it was left without any quality. TAORUS waited three seconds for the new one to appear and then said "TIDAL did not respond". The test did not notice, because our stand-in for TIDAL accepted the short form too.

**Now.** Both names are sent, and the stand-in is as strict as the real page. If TIDAL keeps the old quality, the message says which one it kept. Two other open-source projects that talk to TIDAL's page use the same form. No code was taken from them.

## 7. Research gave up too early

**Before.** Gemini writes only from texts that TAORUS gives it. Texts come from Wikipedia and, with a Tavily key, from the web. With neither, TAORUS returned "nothing" at once, without asking Gemini, and kept that for 90 days. A key added later was not used for the album that was on.

**Now.** "Nothing to read" is not kept and is explained in the window. A search that really found nothing is kept for one day. Adding a key makes TAORUS ask again. If one service fails, its name is shown, and if only the web search fails, the open databases are still used. A text that the check refuses gets one second try with the same strict check. When Gemini is busy, the web search is not paid for twice.

## 8. A black area over the page

**Why.** The official video is a view of its own that lies on top of our window. It does not scroll with the page, and TAORUS only moved it when the window changed its size. So it stayed and covered what scrolled beneath it.

**Now.** Scrolling moves it. At the upper edge it cannot be cut, so there it rests and the still picture stands in until you scroll back. The music goes on. The place for the video also has the shape of a video, without wide black bars.

## 9. Moving covers

Labels can deliver a moving cover with an album. Apple's page receives the address when it asks for `editorialVideo`. **Apple does not document this for other programs**, so it may stop at any time, and then the still cover stays. Not every album has one.

They are shown in the Apple Music interface while Apple Music is the service: on the page of an album or playlist, and in the large player in place of the record. A button there and a switch in Settings, Appearance, bring the record back. TAORUS plays the file as Apple sends it, silent, at 768 points, one at a time, and only while it can be seen. "Reduce motion" keeps the still cover.

## 10. Less memory when switching

The recording of 2026-12-30 showed short peaks, up to 1.46 GB against 0.82 GB in between, at each change of service: the old page was still full while the new one loaded. The old one is now asked to give back memory at once and not only when it falls asleep. **Not measured yet.**

## What the window tells you

"Nothing was found" now comes with what was asked, for example: "MusicBrainz does not have this release. Wikipedia has an article about the artist."

## Less work in the background

While you work in another window, the record is drawn 30 times a second instead of 60 and the small moving bars stand still. The recorder on the MSI had shown the same load with and without focus. The gain is **not measured yet**.

## Checked on Windows (2026-12-30), signed out

- **TIDAL quality:** six changes in a row arrived. The old form, sent to the same page, left TIDAL without a quality. Not tested with a paid account.
- **Video in the Spotify look:** leaves the page when scrolled and comes back. A mix of almost six hours showed its picture.
- **Moving covers:** After Hours and Radical Optimism, on the page and in the large player. One run of 20 seconds each: 19 % of a processor core with the moving cover, 21 % with the record, so no clear difference.
- **Photographs and article** now found for a song with two artists in one name, and for an artist without a MusicBrainz story. MusicBrainz was still busy at times.
- **Switching services** still has peaks: 998 to 1477 MB in one run, and 794 to 1818 MB with two quick switches. There is no comparable number from before, so no gain is claimed.
- **Not tested:** research with real keys.
