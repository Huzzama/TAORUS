// What the page that is open lends to the frame around it: its colours, and the place its cover keeps free.
import { INK, PAPER, type Issue } from './colour';

export const PLAIN: Issue = { field: PAPER, words: INK, soft: '#5c5954' };
const DARK: Issue = { field: '#26231f', words: '#f3f0ea', soft: '#c3beb4' };
class Look {
  now = $state.raw<Issue>(PLAIN);
  /** The same for the large player, while it is open. */
  player = $state.raw<Issue>(DARK);
  /** Something lies under the places, so they need a ground. */
  scrolled = $state(false);
  /** The coloured part of a record is above the window, what follows stands on paper. */
  past = $state(false);
  /** The interface stands. What opens from now on arrives with a movement. */
  stands = false;
  /** The width of the scroll bar beside the page. */
  bar = $state(0);
  /** How much of the right side belongs to a cover, in pixels. No word may lie on it. */
  aside = $state(0);
}
export const look = new Look();
/** A new page begins without colours, until it brings its own. */
export function bare() { look.now = PLAIN; look.aside = 0; look.past = false; look.scrolled = false; }
