# What changed in 0.20.0.0

2027-01-01. A ring instead of arms, a full screen for Y2K Chrome, and work that moved to other processor cores.

## The ring

Before, two metal arms stood left and right of the large player, at fixed places. They belonged to the window and not to the record.

Now the 3D stage of the record tells where its disc is (`bounds()` in `media/theater.ts`): the middle, the size, and whether it is round. The metal asks for that on every picture. So the ring follows when the disc slides out, and it turns while music plays. While the disc is inside, or when it is a cassette, a frame stands around it. The frame can stretch: its corners stay, only the straight sides get longer. While a booklet or poster is read, there is no metal at all.

## The full screen

Before, every profile showed the same black full screen. Now a profile can say that it brings its own (`full` in `lib/profile.svelte.ts`). Without that, the shared one is shown, so Default interfaces and Editorial did not change.

Y2K's full screen lies inside its own frame, on the same metal canvas as its other pages. Nothing is made twice, and the metal player simply stays when you enter. While nobody moves the mouse and music plays, it melts away. Playback, the record and its buttons are the shared parts, as everywhere.

With a **music video** there is no ring. The film is the official player's own window above our page, so nothing of ours can lie over it. The metal player stands below it, and the film fills the screen when the player has melted.

## More processor cores

A page has one main thread. It alone may change text and buttons and give orders to the graphics card. So "use all cores" means: take away from it what others can do.

| Work | Before | Now |
|---|---|---|
| Making the metal shapes | Already beside the page, in a worker | The same |
| Compiling the small programs of the graphics card, when a record or metal appears | The page asked for errors after each one, and so waited for the driver | The driver works on its own threads, the page is told when it is ready |
| Sending the pictures of a record to the graphics card | All in the first picture | One for each picture on the screen |
| Painting the room that the metal reflects, for every new colour | Its program was compiled again each time | Compiled once, only the colours change |

More cores do **not** make the standing view cheaper. That is work of the graphics card, and 0.19.1.0 was about it.

## How it was checked

In a browser without a graphics card, with made-up music: drawing the record while the large player opens took 180 ms of the page before and 111 ms after, over four seconds. The longest stop went from 345 to 288 ms, in one run each. Most of what remains there is laying out the page, and drawing without a card. That browser cannot compile beside the page, so the real difference can only be seen on a real computer. Real numbers belong in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

Looked at: vinyl, CD and cassette in full screen, the closed sleeve, a tall window, and a stand-in for a video.
