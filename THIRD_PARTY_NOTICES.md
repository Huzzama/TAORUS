# Third-party notices

| Project | Licence | What TAORUS takes from it |
|---|---|---|
| [Pear Desktop](https://github.com/pear-devs/pear-desktop) (formerly th-ch/youtube-music) | MIT | The way to reach YouTube Music's own data client and queue from inside its page. Written anew, no files copied |
| [tidal-hifi](https://github.com/Mastermindzh/tidal-hifi) | MIT | Names of controls on TIDAL's page, the steps for opening a track's page and pressing play, and the way to find the page's Redux store |
| [YTM Listen](https://github.com/evoziosk/ytm) | MIT | Showed that a hidden player works in Tauri 2. The `yt-navigate` event used to start a song, and reading the playing format from the player's own statistics |
| [ytmusicapi](https://github.com/sigma67/ytmusicapi) | MIT | Names of YouTube Music's library and playlist endpoints. No code copied |
| [Tauri](https://tauri.app), [Svelte](https://svelte.dev), [ts-rs](https://github.com/Aleph-Alpha/ts-rs) | MIT or Apache-2.0 | Libraries |
| [three.js](https://threejs.org) | MIT | Library for the records, CDs and cassettes, and for the liquid metal |
| [material-color-utilities](https://github.com/material-foundation/material-color-utilities) by Google | Apache-2.0 | Makes the colour roles of Material 3 from one colour |
| [OKLab](https://bottosson.github.io/posts/oklab/) by Björn Ottosson | Public domain | The colour formulas in `palette.ts` |
| [Figtree](https://github.com/erikdkennedy/figtree), [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), [Inter](https://github.com/rsms/inter), [Archivo](https://github.com/Omnibus-Type/Archivo), [Bodoni Moda](https://github.com/indestructible-type/Bodoni), [Source Serif 4](https://github.com/adobe-fonts/source-serif), [Courier Prime](https://github.com/quoteunquoteapps/CourierPrime), [Michroma](https://github.com/googlefonts/Michroma-font), [Saira](https://github.com/Omnibus-Type/Saira), [Martian Mono](https://github.com/evilmartians/mono), [UnifrakturCook](https://fonts.google.com/specimen/UnifrakturCook), [Stalinist One](https://fonts.google.com/specimen/Stalinist+One), [Silkscreen](https://fonts.google.com/specimen/Silkscreen), [Big Shoulders](https://github.com/xotypeco/big_shoulders), [Geist Mono](https://github.com/vercel/geist-font), [Mona Sans](https://github.com/github/mona-sans), [Unbounded](https://github.com/googlefonts/unbounded), [Onest](https://github.com/googlefonts/onest), [Google Sans Flex](https://github.com/googlefonts/googlesans-flex) | SIL OFL 1.1 | Typefaces, through Fontsource |

Lyrics can come from [LRCLIB](https://lrclib.net), a free service that listeners fill. This is on unless the listener switches it off. No lyrics are shipped with TAORUS.

Stories in booklets come from [MusicBrainz](https://musicbrainz.org) (its core data is CC0) and from [Wikipedia](https://en.wikipedia.org) (CC BY-SA 4.0), when the listener agrees. Each page names its source and licence. Scans from the [Cover Art Archive](https://coverartarchive.org) stay the property of their makers and are shown only when the listener switches them on.

The core uses [ureq](https://github.com/algesten/ureq) (MIT or Apache-2.0) to ask them and [open](https://github.com/Byron/open-rs) (MIT) to open a source in the browser. It uses [keyring](https://github.com/open-source-cooperative/keyring-rs) (MIT or Apache-2.0) to keep your research keys in the vault of the operating system.

If you switch it on and enter keys of your own, texts in booklets are written by [Google Gemini](https://ai.google.dev/gemini-api/terms) from pages found by [Tavily](https://tavily.com/terms). Their terms apply to you directly. No key is shipped with TAORUS.

Photographs on posters can come from [Wikimedia Commons](https://commons.wikimedia.org), when the listener agrees. Each keeps its own licence and names its author on the poster. [Wikidata](https://www.wikidata.org) (CC0) tells which artist is meant. None are shipped with TAORUS.

[TidaLuna](https://github.com/Inrixia/TidaLuna) (Ms-PL) was used to check the names of TIDAL's actions. SONE is GPL-3.0-only. TAORUS studied it and uses none of its code.

## MIT licence text for the projects above

Copyright (c) th-ch <th-ch@users.noreply.github.com> (https://github.com/pear-devs/pear-desktop)

Copyright (c) 2019 Rick van Lieshout (Mastermindzh)

Copyright (c) 2026 YTM Listen contributors

Copyright (c) 2026 sigma67 (ytmusicapi)

Copyright (c) 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
