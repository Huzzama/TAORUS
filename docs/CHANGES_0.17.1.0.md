# What changed in 0.17.1.0

2026-12-31. Repairs of the Editorial prototype. 0.17.0.0 was tried on Windows with real music from YouTube Music, TIDAL and Deezer, and real music showed what made-up music had not. Local only.

| What was wrong | Why | What it does now |
|---|---|---|
| Menus were black on black | The menu took its ground from one colour and its words from another, and both were ink | The menu is a piece of ink with paper words. Its colours are set together |
| A long description ran over the songs | A web address has no spaces, and the column grew with its longest word | The column keeps its width and long words break |
| After changing the window size, the places at the top turned dark on dark covers | One effect did two jobs. When the size changed, it also gave the colours back | Two effects. The colours are given back only when the page goes |
| On the way back, the cover flew in from above the window | The place was measured before the page had scrolled to where it was left | The page scrolls first, then the cover is measured |
| From search, no cover travelled | Results were shown as a numbered list without pictures | Records and artists in a list keep their picture, so there is something to travel. The suggestions do the same |
| The end of the "y" in "Discovery" was cut off, and in "Long Season" the g touched the S | Too little room below the letters | More room below, and more air between lines when a letter hangs down |
| A third line showed under a long title in the large player | The space for hanging letters let the next line look in | The line itself is taller, with no space below |
| Song names were cut in two columns | Two columns depended on the window, not on the space for the songs | Two columns only from 860 pixels for the songs. A long name takes a second line |
| "Album, 2013" and then "2013" | Services say things twice | `facts.ts` leaves out a fact that another one contains |
| The plus of "MOTOMAMI +" stood alone on a line | Every space was a place to break | A sign stays with the word before it |
| Wide headings were narrow and small in the built app only | The build joined `font` and `font-stretch: 122%` into one line. That short form knows words, not percentages, so the browser ignored all of it. Writing `expanded`, or the width axis of the typeface, did not help either: the build rewrites the first and moves the second to where `font` undoes it | The width comes from a variable, which the build leaves alone. Checked in the built files with a browser |

The last one teaches something: the development server and the built app can differ. The pictures taken before showed the development server, where it was right. `ui/test/editorial.test.ts` now refuses the forms that break.

**Found and left alone:** Deezer's Default has the same problem. Its large page headings are meant to be narrow, and in the built app they are not. Changing it would change the look of a Default, so it waits for a decision.

Nothing outside the Editorial folder was changed.

**Checked** in a browser with made-up music at 1536 by 816, 1920 by 1080, 2560 by 1440 and 620 by 1040, and by measuring the way of the cover. The result with real services is in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).
