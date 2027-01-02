# What changed in 0.25.0.0

## Neumorphism

**What was asked:** a complete interface that feels like a physical object, not the existing one with soft shadows.

**What was built:** a new folder, `ui/src/profiles/neu/`. It has its own navigation, player, pages, large player and full screen. It uses the same playback, library, search, lyrics, queue and physical media as every other interface. [The direction](profiles/NEUMORPHISM.md) explains the idea, the colours and the states.

**Why letters are carved by a small program and not by CSS:** a CSS shadow only repeats the outline of a letter. It cannot show a letter that is sunk at one end and raised at the other, or one letter that throws a shadow on the next. `relief.ts` calculates a real height for each point. It works once per picture, not all the time.

**Changes outside the folder:**

| File | Change | Why |
|---|---|---|
| `profiles/index.ts` | One line | To list the interface |
| `lib/profile.svelte.ts`, `kit/Settings.svelte` | A new layout, `relief` | Settings belong to the interface. The other layouts are not touched |
| `package.json` | Unbounded and Onest | Both are free to share under the SIL Open Font License 1.1. Their licence files are in the packages |

## How it was checked

Every screen was drawn with made-up music and looked at, in Chromium: home, library, artists, album, artist, search, suggestions, menu, settings, queue, lyrics, full screen, with a vinyl, a CD and a cassette. Windows of 1536×900, 1180×720 and 820×1100. In the engine of Linux: home, lyrics and full screen.

Pressed and measured: the knob by pointer, wheel and keys, the groove, the play key, fast changes between pages. While a song plays, the large player makes a new picture of the name 1.3 times a second.

**Corrected after looking:** names hard to read where they are sunk, a hard cut in the middle of letters, a cover that lay on the name in low windows, threads that ended in thorns beside a photograph, white names in the full screen that were black on black.

**Not checked:** a real account with real music, macOS, a screen reader, and how much the graphics processor works on a real computer.
