# 0.24.0.0: a progress bar that answers, and Liquid Glass

## The progress bar

**What happened before.** The bar already knew where you were pulling, but only inside itself. Everything else, such as the time, the bars of Experimental and the blade of Y2K Chrome, listened to the music, so it stood still and jumped when you let go. After a jump the service could also report its old place once more, which threw the bar back for a moment.

**What was changed.** There is now one shared value, `app.held`: the place somebody is holding. Every bar and every clock shows it while it exists (`app.shown`). The music itself is asked to jump only once, when you let go.

- The filled part and the handle follow the pointer at once. A click at a far place is a short glide.
- A small sign shows the time you are about to choose.
- Escape, another window or a lost pointer cancels, and the real place comes back.
- Reports from before the jump are ignored for up to 2.5 seconds.

It is one component, so all five Defaults, Editorial, Y2K Chrome, Experimental, Liquid Glass and the full screen have it.

## Names and states

Y2K Chrome and Experimental are no longer called prototypes. All five services are marked as integrated and can be chosen without the setting for services on trial, which is gone from the settings page.

## Liquid Glass

The direction and how the glass works: [LIQUID_GLASS.md](profiles/LIQUID_GLASS.md).

## How it was checked

| Check | Result |
|---|---|
| Pulling, cancelling with Escape and letting go | In TIDAL, YouTube Music and Spotify Default, Editorial, Y2K Chrome, Experimental and Liquid Glass, in Chrome with made-up music |
| Liquid Glass looked at | All pages in Chrome, also in an upright window. Home, album and large player in WebKitGTK, the engine of Linux |
| Drawing while music is paused | None in two seconds |
| Type check and unit tests | Passed |
| Real accounts, real music, speed on a real graphics card | **Not checked** |
