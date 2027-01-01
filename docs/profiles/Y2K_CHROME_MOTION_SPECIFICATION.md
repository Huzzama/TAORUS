# Y2K Chrome: motion specification

Status, 2027-01-01: proposal. No movement has been built or seen yet. Times are starting points for the prototype.

## 1. Character

Heavy liquid: starts slowly, flows, settles without bouncing. Editorial turns pages. Y2K Chrome **melts and sets**.

Music comes first. No movement waits for playback, and playback never waits for a movement. A click counts at once, even while something still moves.

## 2. Background environment

- One room for the whole profile. It lives in the shell and not in a page, so changing page does not create it again.
- Each page has an arrangement: place of camera, heart, star, colours of the room. A change of page moves from one arrangement to the next.
- At rest it drifts very slowly, one cycle in 40 to 60 seconds, at 30 pictures per second at most.
- It stops when the window is hidden, when the video or the full-screen record covers it, and when the option is off. It slows down when the window has no focus.
- It restarts from the same place without a jump.

## 3. Liquid transitions

What is possible decides the technique. WebGL cannot bend the real page, because a browser does not give it the page as a picture. So the metal moves **in the room behind**, while the page itself leaves and arrives through a soft, flowing edge (a CSS mask). Both share the same timing and read as one.

| Interaction | What is seen | Time |
|---|---|---|
| Page to page | The object melts, an edge of liquid passes across, the next object is pulled out of it | 520 ms, readable after 260 ms |
| Open a record | Cover travels from the list to its place, its colours enter the room | 560 ms |
| Artwork from chrome | The cover appears as a reflection in the metal, comes forward, becomes the real cover | 700 ms, only when a record is opened for the first time |
| Small player to large player | Cover and title stay the same objects. A ring of metal grows around the record and follows it (claws until 0.19) | 560 ms |
| Player creature, page to page | It stays, moves to its place and bends into its new curve | 520 ms |
| Next song | Light runs to the end of the blade, the next thorn of the spine lights up | 300 ms |
| Full screen | Camera moves through the heart. Interface goes first, record remains | 800 ms in, 450 ms out |
| Settings | Light sheet, no 3D change | 240 ms |
| Search results | Lines set one after the other, 20 ms apart, 200 ms in total at most | 260 ms |
| Lyrics line | Next line sharpens, no metal | 300 ms |
| Menu, queue | Glass grows from the button | 180 ms |
| Press a button | Highlight slides across the metal | 120 ms |

Easing: `cubic-bezier(.22,.8,.2,1)` for arriving, `cubic-bezier(.5,0,.8,.4)` for leaving, springs without overshoot for 3D.

**Quick clicks:** the newest wins. A running transition continues from where it is towards the new page. Never two pages left on screen. The checks for this exist from Editorial: 90 quick changes with one page left.

## 4. Hearts and physical media

- Hearts: see [heart system](Y2K_CHROME_HEART_SYSTEM.md#5-movement).
- Record, CD, cassette, booklet and poster keep the movement they have. This profile sets their resting position only.
- Foil on packaging shimmers when the object is turned, and not by itself.

## 5. Reduced motion

When the system asks for less movement, or the option is off:

- The room is drawn once for each page and stands still.
- All changes become a fade of 120 ms.
- No camera movement, no travelling cover, no parallax.

## 6. Checks

Each transition is looked at in slow motion, forwards, backwards and interrupted. Longest picture under 50 ms on the MSI with real music, and the position of the song goes on.
